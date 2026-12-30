import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Clock, FolderKanban, GraduationCap, Plus, Trash2 } from 'lucide-react';
import { db } from '../../db';
import type { DayTask } from '../../db/nuovi-tipi';
import { getSetting } from '../../db/settings';
import { createId } from '../../lib/id';
import { formatLongDate, formatShortDate, formatWeekdayShort, parseISODateSafe, toISODate } from '../../lib/date';
import { dayPercent } from '../../lib/stats';
import { dailyPhrase } from '../../lib/dailyPhrase';
import { commitmentsForDay, dayRelationLabel, dayStrip, shiftISODate } from '../../lib/dayView';
import { normalizeCounters } from '../../lib/withoutDays';
import { ProgressRing } from '../../components/ui/ProgressRing';
import { cn } from '../../lib/cn';

export function TodayPage() {
  const now = useMemo(() => new Date(), []);
  const today = toISODate(now);
  const [selectedDate, setSelectedDate] = useState(today);
  const dateObj = useMemo(() => parseISODateSafe(selectedDate) ?? now, [selectedDate, now]);

  const tasks = useLiveQuery(() => db.tasks.where('date').equals(selectedDate).toArray(), [selectedDate]) ?? [];
  const todayTasks = useLiveQuery(() => db.tasks.where('date').equals(today).toArray(), [today]) ?? [];
  const sessions = useLiveQuery(() => db.sessions.toArray(), []) ?? [];
  const exams = useLiveQuery(() => db.exams.toArray(), []) ?? [];
  const subjects = useLiveQuery(() => db.subjects.toArray(), []) ?? [];
  const plans = useLiveQuery(() => db.plans.toArray(), []) ?? [];
  const yearGoals = useLiveQuery(() => db.yearGoals.toArray(), []) ?? [];
  const diary = useLiveQuery(() => db.diary.toArray(), []) ?? [];
  const withoutSetting = useLiveQuery(() => getSetting<unknown>('senza.counters'), []);

  const [title, setTitle] = useState('');
  const [time, setTime] = useState('');

  const weeklyStrip = useMemo(() => dayStrip(selectedDate, 3), [selectedDate]);
  const commitments = useMemo(
    () => commitmentsForDay({ exams, subjects, plans }, selectedDate),
    [exams, subjects, plans, selectedDate],
  );
  const phrase = useMemo(
    () =>
      dailyPhrase({
        now,
        todayTasks,
        sessions,
        exams,
        subjects,
        plans,
        yearGoals,
        diary,
        withoutCounters: normalizeCounters(withoutSetting),
      }),
    [now, todayTasks, sessions, exams, subjects, plans, yearGoals, diary, withoutSetting],
  );

  const sorted = [...tasks].sort((a, b) => {
    if (!a.time && !b.time) return a.createdAt.localeCompare(b.createdAt);
    if (!a.time) return 1;
    if (!b.time) return -1;
    return a.time.localeCompare(b.time);
  });
  const percent = dayPercent(tasks);
  const doneCount = tasks.filter((t) => t.done).length;
  const isToday = selectedDate === today;

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = title.trim();
    if (!clean) return;
    const task: DayTask = {
      id: createId(),
      date: selectedDate,
      title: clean,
      time: time || undefined,
      done: false,
      createdAt: new Date().toISOString(),
    };
    await db.tasks.put(task);
    setTitle('');
    setTime('');
  };

  const toggle = async (task: DayTask) => {
    await db.tasks.put({ ...task, done: !task.done });
  };

  const remove = async (id: string) => {
    await db.tasks.delete(id);
  };

  return (
    <div className="animate-rise">
      <header className="text-center">
        <p className="label text-cyan-300">{dayRelationLabel(selectedDate, today)}</p>
        <h1 className="serif mt-2 text-[28px] leading-tight text-white md:text-5xl">{formatLongDate(dateObj)}</h1>
        {isToday && <p className="mt-2 text-sm italic text-muted md:mt-3 md:text-[15px]">“{phrase}”</p>}
      </header>

      <nav className="mt-4 flex items-center justify-center gap-1.5 md:mt-6 md:gap-2" aria-label="Scegli il giorno">
        <button
          type="button"
          onClick={() => setSelectedDate((d) => shiftISODate(d, -1))}
          className="btn-ghost h-10 w-10 min-h-0 shrink-0 px-0"
          aria-label="Giorno precedente"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-1 overflow-x-auto">
          {weeklyStrip.map((date) => {
            const selected = date === selectedDate;
            const dayNumber = Number(date.slice(8, 10));
            return (
              <button
                key={date}
                type="button"
                onClick={() => setSelectedDate(date)}
                aria-label={formatLongDate(parseISODateSafe(date) ?? dateObj)}
                aria-pressed={selected}
                className={cn(
                  'flex h-12 w-10 shrink-0 flex-col items-center justify-center rounded-2xl border text-center transition-all active:scale-95 md:w-11',
                  selected
                    ? 'border-transparent bg-gradient-to-br from-violet-500 to-cyan-400 text-white shadow-glow'
                    : 'border-white/10 bg-white/[0.04] text-muted hover:border-white/25 hover:text-white',
                  date === today && !selected && 'border-cyan-300/50 text-cyan-200',
                )}
              >
                <span className="text-[9px] font-semibold uppercase tracking-wide">{formatWeekdayShort(date).slice(0, 3)}</span>
                <span className="serif text-base leading-none">{dayNumber}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setSelectedDate((d) => shiftISODate(d, 1))}
          className="btn-ghost h-10 w-10 min-h-0 shrink-0 px-0"
          aria-label="Giorno successivo"
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </nav>

      {!isToday && (
        <div className="mt-3 text-center">
          <button type="button" onClick={() => setSelectedDate(today)} className="btn-ghost min-h-[38px] px-4 py-1.5 text-xs">
            Torna a oggi
          </button>
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-5 md:mt-10 md:grid-cols-[380px_1fr] md:gap-8">
        <section className="glass glass-glow flex flex-col items-center p-6 md:p-8">
          <ProgressRing percent={percent} size={220} stroke={16} label={`Percentuale della giornata${isToday ? '' : ` del ${formatShortDate(selectedDate)}`}`}>
            <span className="serif text-5xl text-white md:text-6xl">{percent}%</span>
            <span className="label mt-1 text-center">{isToday ? 'della giornata' : 'del giorno'}</span>
          </ProgressRing>
          <p className="mt-6 text-sm text-muted">
            {doneCount} di {tasks.length} task completati
          </p>
          {tasks.length > 0 && (
            <p className="mt-1 text-xs text-muted/80">
              {percent === 100 ? 'Giornata chiusa: ottimo lavoro.' : 'Spunta un task per far salire la giornata.'}
            </p>
          )}
        </section>

        <section className="glass p-5 md:p-8">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">{isToday ? 'Task del giorno' : `Task di ${formatShortDate(selectedDate)}`}</h2>
            <span className="chip">{tasks.length} in programma</span>
          </div>

          {commitments.length > 0 && (
            <section className="mt-4 rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4" aria-label="Impegni del giorno">
              <h3 className="label text-cyan-300/90">Impegni</h3>
              <ul className="mt-2.5 space-y-2">
                {commitments.map((item) => (
                  <li key={item.id} className="flex items-center gap-3 text-sm text-white">
                    {item.kind === 'exam' ? (
                      <GraduationCap className="h-4 w-4 shrink-0 text-violet-300" aria-hidden="true" />
                    ) : (
                      <FolderKanban className="h-4 w-4 shrink-0 text-cyan-300" aria-hidden="true" />
                    )}
                    <span className="min-w-0 flex-1">{item.title}</span>
                    <span className="chip shrink-0">{item.label}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <form onSubmit={addTask} className="mt-5 flex flex-wrap gap-2.5 md:flex-nowrap md:gap-3">
            <input
              className="field w-full md:w-auto md:flex-1"
              placeholder="Aggiungi un task…"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              aria-label="Titolo del task"
            />
            <input
              className="field w-32 md:w-36"
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              aria-label="Orario (facoltativo)"
            />
            <button type="submit" className="btn-primary shrink-0">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Aggiungi
            </button>
          </form>

          <ul className="mt-6 space-y-2.5">
            {sorted.length === 0 && (
              <li className="rounded-2xl border border-dashed border-white/10 px-5 py-10 text-center text-sm text-muted">
                Nessun task per {isToday ? 'oggi' : formatShortDate(selectedDate)}. Scrivi il primo qui sopra.
              </li>
            )}
            {sorted.map((task) => (
              <li
                key={task.id}
                className={cn(
                  'group flex items-center gap-4 rounded-2xl border border-white/[0.07] bg-white/[0.03] px-4 py-3 transition-colors hover:border-white/15',
                  task.done && 'opacity-60',
                )}
              >
                <button
                  type="button"
                  onClick={() => toggle(task)}
                  aria-label={task.done ? `Segna come da fare: ${task.title}` : `Segna come fatto: ${task.title}`}
                  aria-pressed={task.done}
                  className={cn(
                    'flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all md:h-7 md:w-7',
                    task.done
                      ? 'border-transparent bg-gradient-to-br from-cyan-400 to-violet-500 text-white shadow-glow-cyan'
                      : 'border-white/25 text-transparent hover:border-cyan-300',
                  )}
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                </button>
                <span
                  className={cn(
                    'flex-1 text-[15px] text-white',
                    task.done && 'line-through decoration-white/40',
                  )}
                >
                  {task.title}
                </span>
                {task.time && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-400/10 px-3 py-1 text-xs font-medium text-cyan-300">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {task.time}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => remove(task.id)}
                  aria-label={`Elimina task ${task.title}`}
                  className="p-2 text-muted/50 transition-colors hover:text-rose-300 md:opacity-0 md:group-hover:opacity-100"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

export default TodayPage;
