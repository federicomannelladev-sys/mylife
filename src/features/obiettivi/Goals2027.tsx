import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect } from 'react';
import { db } from '../../db';
import { YEAR_GOALS_2027, sortYearGoals } from '../../db/obiettivi-2027';
import { getSetting, setSetting } from '../../db/settings';
import { AnnualGoals } from './AnnualGoals';
import { MonthlyGoals } from './MonthlyGoals';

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

  const sortedGoals = sortYearGoals(goals ?? []);
  const annual = sortedGoals.filter((g) => g.kind === 'annual');
  const annualDone = annual.filter((g) => g.current >= g.target).length;
  const annualPercent = annual.length === 0 ? 0 : Math.round((annualDone / annual.length) * 100);
  const monthly = sortedGoals.filter((g) => g.kind === 'monthly');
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
        <AnnualGoals goals={annual} />
      </div>

      <div className="glass mt-5 p-5 md:mt-6 md:p-6">
        <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-cyan-300">
          Obiettivi del mese <span className="text-muted">· {monthlyDone} su {monthly.length}</span>
        </h2>
        <p className="mt-1 text-xs text-muted">Spunta il mese quando l'obiettivo è fatto.</p>
        <MonthlyGoals goals={monthly} />
      </div>
    </section>
  );
}

export default Goals2027;
