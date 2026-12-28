import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { db } from '../../db';
import type { YearGoal } from '../../db/obiettivi-2027';
import { clampCurrent, isCheckGoal } from '../../db/obiettivi-2027';
import { createId } from '../../lib/id';

const BAR_COLOR = '#a78bfa';

function goalPercent(goal: YearGoal): number {
  if (goal.target <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((goal.current / goal.target) * 100)));
}

function parseNumber(raw: string): number | null {
  if (raw.trim() === '') return null;
  const value = Number(raw.replace(',', '.'));
  return Number.isFinite(value) ? value : null;
}

/** Riga di un obiettivo annuale: titolo, barra, valore attuale, modifica ed eliminazione. */
function AnnualGoalRow({ goal, position }: { goal: YearGoal; position: number }) {
  const [draft, setDraft] = useState(String(goal.current));
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(goal.title);
  const [editTarget, setEditTarget] = useState(String(goal.target));
  const [editUnit, setEditUnit] = useState(goal.unit === 'fatto' ? '' : goal.unit);
  const [editNoNumber, setEditNoNumber] = useState(() => isCheckGoal(goal));

  useEffect(() => {
    setDraft(String(goal.current));
  }, [goal.current]);

  const percent = goalPercent(goal);
  const checkGoal = isCheckGoal(goal);

  const saveCurrent = (raw: string) => {
    setDraft(raw);
    const value = parseNumber(raw);
    if (raw.trim() === '') return;
    if (value === null) return;
    const clamped = Math.max(0, Math.min(goal.target, value));
    if (clamped !== goal.current) {
      const done = clamped >= goal.target;
      db.yearGoals.put({ ...goal, current: clamped, done, updatedAt: new Date().toISOString() });
    }
  };

  const commitCurrent = () => {
    const value = parseNumber(draft);
    if (draft.trim() === '' || value === null) setDraft(String(goal.current));
  };

  const toggleCheck = () => {
    const done = !(goal.current >= goal.target);
    db.yearGoals.put({
      ...goal,
      current: done ? goal.target : 0,
      done,
      updatedAt: new Date().toISOString(),
    });
  };

  const startEdit = () => {
    setEditTitle(goal.title);
    setEditTarget(String(goal.target));
    setEditUnit(goal.unit === 'fatto' ? '' : goal.unit);
    setEditNoNumber(isCheckGoal(goal));
    setEditing(true);
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = editTitle.trim();
    if (!title) return;
    const target = editNoNumber ? 1 : parseNumber(editTarget);
    if (target === null || target <= 0) return;
    const unit = editNoNumber ? 'fatto' : editUnit.trim();
    const wasCheck = isCheckGoal(goal);
    const current = wasCheck && !editNoNumber ? 0 : clampCurrent(goal.current, target);
    await db.yearGoals.put({
      ...goal,
      title,
      target,
      unit,
      checkbox: editNoNumber ? true : undefined,
      current,
      done: current >= target,
      updatedAt: new Date().toISOString(),
    });
    setEditing(false);
  };

  if (editing) {
    return (
      <li className="rounded-2xl border border-violet-300/30 bg-white/[0.05] p-4 md:p-5">
        <form onSubmit={saveEdit} className="grid grid-cols-2 items-end gap-3">
          <label className="col-span-2 flex flex-col gap-1.5 text-xs text-muted">
            Titolo
            <input
              className="field"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              aria-label="Titolo obiettivo"
              autoFocus
            />
          </label>
          <label className="col-span-2 flex cursor-pointer items-center gap-2 text-sm text-white/85">
            <input
              type="checkbox"
              checked={editNoNumber}
              onChange={(e) => setEditNoNumber(e.target.checked)}
              className="h-4 w-4 accent-violet-500"
            />
            Obiettivo senza numero (solo casella da spuntare)
          </label>
          {!editNoNumber && (
            <>
              <label className="flex flex-col gap-1.5 text-xs text-muted">
                Valore obiettivo
                <input
                  className="field"
                  inputMode="decimal"
                  value={editTarget}
                  onChange={(e) => setEditTarget(e.target.value)}
                  aria-label="Valore obiettivo"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-xs text-muted">
                Unità
                <input
                  className="field"
                  placeholder="es. libri"
                  value={editUnit}
                  onChange={(e) => setEditUnit(e.target.value)}
                  aria-label="Unità obiettivo"
                />
              </label>
            </>
          )}
          <div className="col-span-2 flex gap-2">
            <button type="submit" className="btn-primary flex-1">
              Salva
            </button>
            <button type="button" onClick={() => setEditing(false)} className="btn-ghost">
              Annulla
            </button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4 md:p-5">
      <div className="flex items-start gap-3">
        <span className="serif w-7 shrink-0 text-xl leading-none text-violet-300/80">
          {String(position).padStart(2, '0')}
        </span>
        <span className="flex-1 text-[15px] font-medium leading-snug text-white md:text-base">{goal.title}</span>
        <span className="serif shrink-0 text-xl text-white md:text-2xl">{percent}%</span>
      </div>
      <div className="progress-track mt-3">
        <div
          className="progress-fill"
          style={{
            width: `${percent}%`,
            background: `linear-gradient(90deg, ${BAR_COLOR}aa, ${BAR_COLOR})`,
            boxShadow: `0 0 14px ${BAR_COLOR}88`,
          }}
        />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted">
        {checkGoal ? (
          <label className="flex cursor-pointer items-center gap-2 text-sm text-white/85">
            <input
              type="checkbox"
              checked={goal.current >= goal.target}
              onChange={toggleCheck}
              aria-label={`Fatto: ${goal.title}`}
              className="h-5 w-5 accent-violet-500"
            />
            Fatto
          </label>
        ) : (
          <>
            <label className="sr-only" htmlFor={`anno-${goal.id}`}>
              Valore attuale di {goal.title}
            </label>
            <input
              id={`anno-${goal.id}`}
              className="field w-24 shrink-0 text-center"
              inputMode="decimal"
              value={draft}
              onChange={(e) => saveCurrent(e.target.value)}
              onBlur={commitCurrent}
            />
            <span>
              / <span className="text-white">{goal.target}</span> {goal.unit}
            </span>
          </>
        )}
        {percent >= 100 && (
          <span className="rounded-full bg-emerald-400/15 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
            Completato
          </span>
        )}
        <span className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={startEdit}
            aria-label={`Modifica obiettivo ${goal.title}`}
            className="rounded-full p-2 text-muted transition-colors hover:bg-white/10 hover:text-white"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => db.yearGoals.delete(goal.id)}
            aria-label={`Elimina obiettivo ${goal.title}`}
            className="rounded-full p-2 text-muted transition-colors hover:bg-white/10 hover:text-rose-300"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </span>
      </div>
    </li>
  );
}

/** Elenco degli obiettivi dell'anno, con aggiunta in fondo. */
export function AnnualGoals({ goals }: { goals: YearGoal[] }) {
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [noNumber, setNoNumber] = useState(false);
  const [target, setTarget] = useState('');
  const [unit, setUnit] = useState('');
  const [error, setError] = useState<string | null>(null);

  const startAdd = () => {
    setAdding(true);
    setTitle('');
    setNoNumber(false);
    setTarget('');
    setUnit('');
    setError(null);
  };

  const addGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Scrivi il titolo dell’obiettivo.');
      return;
    }
    const targetValue = noNumber ? 1 : parseNumber(target);
    if (targetValue === null || targetValue <= 0) {
      setError('Il valore obiettivo deve essere un numero maggiore di zero.');
      return;
    }
    const maxOrder = goals.reduce((max, g) => Math.max(max, g.order), 0);
    const goal: YearGoal = {
      id: createId(),
      kind: 'annual',
      title: cleanTitle,
      current: 0,
      target: targetValue,
      unit: noNumber ? 'fatto' : unit.trim(),
      done: false,
      ...(noNumber ? { checkbox: true } : {}),
      order: maxOrder + 1,
      updatedAt: new Date().toISOString(),
    };
    await db.yearGoals.put(goal);
    setAdding(false);
    setError(null);
  };

  return (
    <>
      <div className="mt-4 flex items-center justify-end">
        <button type="button" onClick={startAdd} className="btn-ghost">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Aggiungi obiettivo
        </button>
      </div>

      {adding && (
        <form
          onSubmit={addGoal}
          className="mt-3 grid grid-cols-2 items-end gap-3 rounded-2xl border border-violet-300/30 bg-white/[0.05] p-4"
        >
          <label className="col-span-2 flex flex-col gap-1.5 text-xs text-muted">
            Titolo
            <input
              className="field"
              placeholder="Nuovo obiettivo"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              aria-label="Titolo nuovo obiettivo annuale"
              autoFocus
            />
          </label>
          <label className="col-span-2 flex cursor-pointer items-center gap-2 text-sm text-white/85">
            <input
              type="checkbox"
              checked={noNumber}
              onChange={(e) => setNoNumber(e.target.checked)}
              className="h-4 w-4 accent-violet-500"
            />
            Obiettivo senza numero (solo casella da spuntare)
          </label>
          {!noNumber && (
            <>
              <label className="flex flex-col gap-1.5 text-xs text-muted">
                Valore obiettivo
                <input
                  className="field"
                  inputMode="decimal"
                  placeholder="es. 20"
                  value={target}
                  onChange={(e) => setTarget(e.target.value)}
                  aria-label="Valore obiettivo nuovo"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-xs text-muted">
                Unità
                <input
                  className="field"
                  placeholder="es. libri"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  aria-label="Unità nuovo obiettivo"
                />
              </label>
            </>
          )}
          {error && <p className="col-span-2 text-xs text-rose-300">{error}</p>}
          <div className="col-span-2 flex gap-2">
            <button type="submit" className="btn-primary flex-1">
              Salva obiettivo
            </button>
            <button type="button" onClick={() => setAdding(false)} className="btn-ghost">
              Annulla
            </button>
          </div>
        </form>
      )}

      <ul className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        {goals.map((goal, index) => (
          <AnnualGoalRow key={goal.id} goal={goal} position={index + 1} />
        ))}
        {goals.length === 0 && (
          <li className="col-span-full rounded-2xl border border-dashed border-white/10 px-5 py-8 text-center text-sm text-muted">
            Nessun obiettivo dell'anno. Aggiungine uno qui sopra.
          </li>
        )}
      </ul>
    </>
  );
}

export default AnnualGoals;
