import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { db } from '../../db';
import type { YearGoal } from '../../db/obiettivi-2027';
import { YEAR_GOALS_2027 } from '../../db/obiettivi-2027';
import { getSetting, setSetting } from '../../db/settings';

const BAR_COLOR = '#a78bfa';

function goalPercent(goal: YearGoal): number {
  if (goal.target <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((goal.current / goal.target) * 100)));
}

/** Riga di un obiettivo annuale: titolo, barra e valore attuale modificabile. */
function AnnualGoalRow({ goal }: { goal: YearGoal }) {
  const [draft, setDraft] = useState(String(goal.current));

  useEffect(() => {
    setDraft(String(goal.current));
  }, [goal.current]);

  const percent = goalPercent(goal);

  const save = (raw: string) => {
    setDraft(raw);
    if (raw.trim() === '') return;
    const value = Number(raw.replace(',', '.'));
    if (!Number.isFinite(value)) return;
    const clamped = Math.max(0, Math.min(goal.target, value));
    if (clamped !== goal.current) {
      const done = clamped >= goal.target;
      db.yearGoals.put({ ...goal, current: clamped, done, updatedAt: new Date().toISOString() });
    }
  };

  const commit = () => {
    const value = Number(draft.replace(',', '.'));
    if (draft.trim() === '' || !Number.isFinite(value)) setDraft(String(goal.current));
  };

  return (
    <li className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4 md:p-5">
      <div className="flex items-start gap-3">
        <span className="serif w-7 shrink-0 text-xl leading-none text-violet-300/80">
          {String(goal.order).padStart(2, '0')}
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
        <label className="sr-only" htmlFor={`anno-${goal.id}`}>
          Valore attuale di {goal.title}
        </label>
        <input
          id={`anno-${goal.id}`}
          className="field w-24 shrink-0 text-center"
          inputMode="decimal"
          value={draft}
          onChange={(e) => save(e.target.value)}
          onBlur={commit}
        />
        <span>
          / <span className="text-white">{goal.target}</span> {goal.unit}
        </span>
        {percent >= 100 && (
          <span className="ml-auto rounded-full bg-emerald-400/15 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
            Completato
          </span>
        )}
      </div>
    </li>
  );
}

/** Riga di un obiettivo mensile: casella da spuntare quando è fatto. */
function MonthlyGoalRow({ goal }: { goal: YearGoal }) {
  const toggle = () => {
    const done = !goal.done;
    db.yearGoals.put({
      ...goal,
      done,
      current: done ? goal.target : 0,
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <li>
      <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.03] p-3.5 transition-colors hover:bg-white/[0.06] md:p-4">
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
    </li>
  );
}

export function Goals2027() {
  const goals = useLiveQuery(() => db.yearGoals.toArray(), []);

  // I predefiniti si caricano una sola volta: se l'utente svuota la lista, resta vuota.
  useEffect(() => {
    void (async () => {
      try {
        const seeded = await getSetting<boolean>('yearGoals.seeded');
        if (seeded) return;
        const count = await db.yearGoals.count();
        if (count === 0) await db.yearGoals.bulkPut(YEAR_GOALS_2027);
        await setSetting('yearGoals.seeded', true);
      } catch {
        // Se la lettura fallisce, il caricamento riprova al prossimo avvio.
      }
    })();
  }, []);

  const annual = (goals ?? [])
    .filter((g) => g.kind === 'annual')
    .sort((a, b) => a.order - b.order);
  const annualDone = annual.filter((g) => g.current >= g.target).length;
  const annualPercent = annual.length === 0 ? 0 : Math.round((annualDone / annual.length) * 100);
  const monthly = (goals ?? [])
    .filter((g) => g.kind === 'monthly')
    .sort((a, b) => a.order - b.order);
  const monthlyDone = monthly.filter((g) => g.done).length;

  return (
    <section className="mt-8 md:mt-10" aria-label="Obiettivi 2027">
      <header className="text-center">
        <p className="label text-violet-300">OBIETTIVI 2027</p>
        <h1 className="serif mt-1 text-[52px] leading-none text-white md:text-[76px]">{annualPercent}%</h1>
        <p className="mt-1 text-[15px] text-white/80">
          obiettivi dell'anno completati · {annualDone} su {annual.length}
        </p>
      </header>

      <div className="glass mt-5 p-5 md:mt-6 md:p-6">
        <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-violet-300">
          Obiettivi dell'anno
        </h2>
        <p className="mt-1 text-xs text-muted">
          Imposta il valore attuale di ogni obiettivo: la barra mostra quanto manca.
        </p>
        <ul className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {annual.map((goal) => (
            <AnnualGoalRow key={goal.id} goal={goal} />
          ))}
        </ul>
      </div>

      <div className="glass mt-5 p-5 md:mt-6 md:p-6">
        <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-cyan-300">
          Obiettivi del mese <span className="text-muted">· {monthlyDone} su {monthly.length}</span>
        </h2>
        <p className="mt-1 text-xs text-muted">Spunta il mese quando l'obiettivo è fatto.</p>
        <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {monthly.map((goal) => (
            <MonthlyGoalRow key={goal.id} goal={goal} />
          ))}
        </ul>
      </div>
    </section>
  );
}

export default Goals2027;
