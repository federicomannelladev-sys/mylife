import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { db } from '../../db';
import type { YearGoal } from '../../db/obiettivi-2027';
import { MONTH_NAMES } from '../../db/obiettivi-2027';
import { createId } from '../../lib/id';

/** Riga di un obiettivo mensile: casella, mese, testo, modifica (anche di mese) ed eliminazione. */
function MonthlyGoalRow({ goal }: { goal: YearGoal }) {
  const [editing, setEditing] = useState(false);
  const [editMonth, setEditMonth] = useState(goal.month ?? MONTH_NAMES[0]!);
  const [editTitle, setEditTitle] = useState(goal.title);

  const toggle = () => {
    const done = !goal.done;
    db.yearGoals.put({
      ...goal,
      done,
      current: done ? goal.target : 0,
      updatedAt: new Date().toISOString(),
    });
  };

  const startEdit = () => {
    setEditMonth(goal.month ?? MONTH_NAMES[0]!);
    setEditTitle(goal.title);
    setEditing(true);
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = editTitle.trim();
    if (!title) return;
    await db.yearGoals.put({
      ...goal,
      month: editMonth,
      title,
      updatedAt: new Date().toISOString(),
    });
    setEditing(false);
  };

  if (editing) {
    return (
      <li className="rounded-2xl border border-cyan-300/30 bg-white/[0.05] p-3.5 md:p-4">
        <form onSubmit={saveEdit} className="grid grid-cols-[auto_1fr] items-end gap-3">
          <label className="flex flex-col gap-1.5 text-xs text-muted">
            Mese
            <select
              className="field"
              value={editMonth}
              onChange={(e) => setEditMonth(e.target.value)}
              aria-label="Mese obiettivo"
            >
              {MONTH_NAMES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-xs text-muted">
            Testo
            <input
              className="field"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              aria-label="Testo obiettivo mensile"
              autoFocus
            />
          </label>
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
    <li className="flex items-start gap-2 rounded-2xl border border-white/[0.07] bg-white/[0.03] p-3.5 transition-colors hover:bg-white/[0.06] md:p-4">
      <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          checked={goal.done}
          onChange={toggle}
          aria-label={`${goal.month}: ${goal.title}`}
          className="mt-0.5 h-5 w-5 shrink-0 accent-violet-500"
        />
        <span className="min-w-0 flex-1">
          <span
            className={`block text-[11px] font-semibold uppercase tracking-[0.14em] ${
              goal.done ? 'text-emerald-300' : 'text-cyan-300'
            }`}
          >
            {goal.month}
          </span>
          <span
            className={`mt-0.5 block text-[15px] leading-snug ${
              goal.done ? 'text-white/50 line-through' : 'text-white'
            }`}
          >
            {goal.title}
          </span>
        </span>
      </label>
      <span className="flex shrink-0 items-center gap-0.5">
        <button
          type="button"
          onClick={startEdit}
          aria-label={`Modifica obiettivo del mese ${goal.month}: ${goal.title}`}
          className="rounded-full p-2 text-muted transition-colors hover:bg-white/10 hover:text-white"
        >
          <Pencil className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => db.yearGoals.delete(goal.id)}
          aria-label={`Elimina obiettivo del mese ${goal.month}: ${goal.title}`}
          className="rounded-full p-2 text-muted transition-colors hover:bg-white/10 hover:text-rose-300"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </span>
    </li>
  );
}

/** Elenco degli obiettivi del mese in ordine cronologico, con aggiunta in fondo. */
export function MonthlyGoals({ goals }: { goals: YearGoal[] }) {
  const [adding, setAdding] = useState(false);
  const [month, setMonth] = useState(() => MONTH_NAMES[new Date().getMonth()] ?? MONTH_NAMES[0]!);
  const [title, setTitle] = useState('');
  const [error, setError] = useState<string | null>(null);

  const startAdd = () => {
    setAdding(true);
    setMonth(MONTH_NAMES[new Date().getMonth()] ?? MONTH_NAMES[0]!);
    setTitle('');
    setError(null);
  };

  const addGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Scrivi il testo dell’obiettivo.');
      return;
    }
    const maxOrder = goals.reduce((max, g) => Math.max(max, g.order), 0);
    const goal: YearGoal = {
      id: createId(),
      kind: 'monthly',
      month,
      title: cleanTitle,
      current: 0,
      target: 1,
      unit: '',
      done: false,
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
          className="mt-3 grid grid-cols-[auto_1fr] items-end gap-3 rounded-2xl border border-cyan-300/30 bg-white/[0.05] p-4"
        >
          <label className="flex flex-col gap-1.5 text-xs text-muted">
            Mese
            <select
              className="field"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              aria-label="Mese nuovo obiettivo"
            >
              {MONTH_NAMES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-xs text-muted">
            Testo
            <input
              className="field"
              placeholder="Nuovo obiettivo del mese"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              aria-label="Testo nuovo obiettivo mensile"
              autoFocus
            />
          </label>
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

      <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        {goals.map((goal) => (
          <MonthlyGoalRow key={goal.id} goal={goal} />
        ))}
        {goals.length === 0 && (
          <li className="col-span-full rounded-2xl border border-dashed border-white/10 px-5 py-8 text-center text-sm text-muted">
            Nessun obiettivo del mese. Aggiungine uno qui sopra.
          </li>
        )}
      </ul>
    </>
  );
}

export default MonthlyGoals;
