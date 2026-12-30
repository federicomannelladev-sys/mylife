import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db';
import { toISODate } from '../../lib/date';
import { buildYearDots, yearDotSummary, YEAR_DOTS_YEAR } from '../../lib/yearDots';
import { cn } from '../../lib/cn';

const MONTH_INITIALS = ['G', 'F', 'M', 'A', 'M', 'G', 'L', 'A', 'S', 'O', 'N', 'D'];

/** Scheda della Home: 365 puntini, uno per ogni giorno del 2027. */
export function YearDots() {
  const tasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];
  const sessions = useLiveQuery(() => db.sessions.toArray(), []) ?? [];
  const diary = useLiveQuery(() => db.diary.toArray(), []) ?? [];
  const withoutSetting = useLiveQuery(() => db.settings.get('senza.counters'), []);
  const withoutDays = Array.isArray(withoutSetting?.value)
    ? (withoutSetting!.value as { days?: unknown }[]).flatMap((counter) =>
        Array.isArray(counter?.days)
          ? counter.days.filter((d): d is string => typeof d === 'string')
          : [],
      )
    : [];

  const dots = buildYearDots({ tasks, sessions, diary, withoutDays }, YEAR_DOTS_YEAR);
  const summary = yearDotSummary(dots);
  const today = toISODate(new Date());

  return (
    <section
      className="glass mt-6 w-full max-w-[520px] animate-fade-in p-4 md:mt-8 md:p-5"
      style={{ animationDelay: '560ms' }}
      aria-label={`I puntini dell'anno ${YEAR_DOTS_YEAR}`}
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[10px] font-semibold uppercase tracking-[0.28em] text-muted">
          Il {YEAR_DOTS_YEAR} in puntini
        </h2>
        <p className="text-[10px] uppercase tracking-[0.16em] text-cyan-300/90">
          {summary.active}{' '}
          {summary.active === 1 ? 'giorno' : 'giorni'} su {summary.total}
        </p>
      </div>

      <div className="mt-3 grid grid-cols-12 gap-x-1 gap-y-0.5 text-center" aria-hidden="true">
        {MONTH_INITIALS.map((letter, i) => (
          <span key={i} className="text-[8px] font-medium uppercase leading-none text-muted/60">
            {letter}
          </span>
        ))}
      </div>

      <div
        className="mt-1.5 flex flex-wrap gap-[3px]"
        role="img"
        aria-label={`${summary.active} giorni su ${summary.total} con almeno una cosa fatta nel ${YEAR_DOTS_YEAR}`}
      >
        {dots.map((dot) => (
          <span
            key={dot.date}
            data-active={dot.active ? 'true' : 'false'}
            title={`${dot.date}${dot.active ? ' · fatto' : ''}`}
            className={cn(
              'h-[7px] w-[7px] rounded-full transition-colors md:h-[8px] md:w-[8px]',
              dot.active
                ? 'bg-gradient-to-br from-violet-400 to-cyan-300 shadow-[0_0_6px_rgba(34,211,238,0.45)]'
                : 'bg-white/[0.07]',
              dot.date === today && 'ring-1 ring-white/60 ring-offset-1 ring-offset-[#0d0a1f]',
            )}
          />
        ))}
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-muted">
        Ogni puntino è un giorno. Si accende quando il giorno ha almeno una cosa fatta o spuntata.
      </p>
    </section>
  );
}

export default YearDots;
