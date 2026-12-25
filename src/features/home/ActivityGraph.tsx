import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db';
import { activityByDay, activityGrid, activityLevel } from '../../lib/stats';
import { formatShortDate } from '../../lib/date';
import { cn } from '../../lib/cn';

const LEVEL_CLASS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'bg-white/[0.05]',
  1: 'bg-violet-400/25',
  2: 'bg-violet-400/50',
  3: 'bg-violet-400/80',
  4: 'bg-gradient-to-br from-violet-400 to-cyan-300',
};

const WEEKDAYS = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];

export function ActivityGraph() {
  const tasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];
  const grades = useLiveQuery(() => db.grades.toArray(), []) ?? [];
  const sessions = useLiveQuery(() => db.sessions.toArray(), []) ?? [];
  const diary = useLiveQuery(() => db.diary.toArray(), []) ?? [];
  const targets = useLiveQuery(() => db.targets.toArray(), []) ?? [];
  const plans = useLiveQuery(() => db.plans.toArray(), []) ?? [];

  const byDay = activityByDay({ tasks, grades, sessions, diary, targets, plans });
  const summary = activityGrid(byDay, new Date(), 6);

  return (
    <section
      className="glass mt-6 w-full max-w-[520px] animate-fade-in p-4 md:mt-8 md:p-5"
      style={{ animationDelay: '500ms' }}
      aria-label="Attività degli ultimi 6 mesi"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[10px] font-semibold uppercase tracking-[0.28em] text-muted">Attività</h2>
        <p className="text-[10px] uppercase tracking-[0.16em] text-muted/80">
          {summary.activeDays} {summary.activeDays === 1 ? 'giorno attivo' : 'giorni attivi'} · serie {summary.longestStreak}
        </p>
      </div>

      <div className="mt-3 overflow-x-auto pb-1">
        <div className="inline-flex min-w-full gap-[3px]">
          <div className="mr-1 flex shrink-0 flex-col gap-[3px] pt-[14px]" aria-hidden="true">
            {WEEKDAYS.map((day, i) => (
              <span
                key={i}
                className="flex h-[11px] w-3 items-center text-[8px] leading-none text-muted/60 md:h-[12px]"
              >
                {i % 2 === 0 ? day : ''}
              </span>
            ))}
          </div>
          {summary.weeks.map((week, wi) => (
            <div key={wi} className="flex shrink-0 flex-col gap-[3px]">
              <span className="h-[11px] whitespace-nowrap text-[8px] font-medium uppercase tracking-wider leading-none text-muted/70">
                {week.monthLabel ?? ''}
              </span>
              {week.days.map((day) => {
                const level = day.future ? 0 : activityLevel(day.value);
                return (
                  <span
                    key={day.date}
                    title={
                      day.future
                        ? undefined
                        : `${formatShortDate(day.date)} · ${day.value} ${day.value === 1 ? 'azione' : 'azioni'}`
                    }
                    aria-label={day.future ? undefined : `${formatShortDate(day.date)}: ${day.value}`}
                    className={cn(
                      'h-[11px] w-[11px] rounded-[2px] md:h-[12px] md:w-[12px]',
                      day.future ? 'bg-transparent' : LEVEL_CLASS[level],
                      level === 4 && 'shadow-[0_0_6px_rgba(34,211,238,0.45)]',
                    )}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10px] uppercase tracking-[0.16em] text-muted">
        <span>
          Serie più lunga {summary.longestStreak} {summary.longestStreak === 1 ? 'giorno' : 'giorni'} · {summary.totalActions}{' '}
          {summary.totalActions === 1 ? 'azione' : 'azioni'}
        </span>
        <span className="flex items-center gap-1.5">
          meno
          {([0, 1, 2, 3, 4] as const).map((level) => (
            <span key={level} className={cn('h-[9px] w-[9px] rounded-[2px]', LEVEL_CLASS[level])} />
          ))}
          più
        </span>
      </div>
    </section>
  );
}

export default ActivityGraph;
