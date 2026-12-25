import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import { Check, Clock, Plus, Trash2 } from 'lucide-react';
import { db } from '../../db';
import type { DayTask } from '../../db/nuovi-tipi';
import { createId } from '../../lib/id';
import { formatLongDate, toISODate } from '../../lib/date';
import { dayPercent } from '../../lib/stats';
import { ProgressRing } from '../../components/ui/ProgressRing';
import { cn } from '../../lib/cn';

const PHRASES = [
  'Fai oggi un passo che domani ti ringrazierà.',
  'La costanza vale più dell’intensità.',
  'Una giornata alla volta, un anno intero cambia.',
  'Piccoli gesti, grandi direzioni.',
  'Chi comincia ha già metà del lavoro fatto.',
  'La chiarezza nasce da ciò che scrivi e fai.',
  'Meglio un’ora fatta che tre pensate.',
  'Il progresso è silenzioso: continua.',
  'Scegli una cosa importante e falla bene.',
  'Ogni giorno è un mattone del tuo anno.',
  'Respira, ordina, agisci.',
  'Misura ciò che conta per te.',
  'Il futuro si costruisce nella routine.',
  'Non serve tutto oggi: serve il prossimo passo.',
  'Tu sei ciò che ripeti ogni giorno.',
];

function phraseOfDay(date: Date): string {
  const start = new Date(date.getFullYear(), 0, 0);
  const day = Math.floor((date.getTime() - start.getTime()) / 86400000);
  return PHRASES[day % PHRASES.length] ?? PHRASES[0]!;
}

export function TodayPage() {
  const now = useMemo(() => new Date(), []);
  const today = toISODate(now);
  const tasks = useLiveQuery(() => db.tasks.where('date').equals(today).toArray(), [today]) ?? [];
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('');

  const sorted = [...tasks].sort((a, b) => {
    if (!a.time && !b.time) return a.createdAt.localeCompare(b.createdAt);
    if (!a.time) return 1;
    if (!b.time) return -1;
    return a.time.localeCompare(b.time);
  });
  const percent = dayPercent(tasks);
  const doneCount = tasks.filter((t) => t.done).length;

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = title.trim();
    if (!clean) return;
    const task: DayTask = {
      id: createId(),
      date: today,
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
        <p className="label text-cyan-300">OGGI</p>
        <h1 className="serif mt-2 text-[28px] leading-tight text-white md:text-5xl">{formatLongDate(now)}</h1>
        <p className="mt-2 text-sm italic text-muted md:mt-3 md:text-[15px]">“{phraseOfDay(now)}”</p>
      </header>

      <div className="mt-6 grid grid-cols-1 gap-5 md:mt-10 md:grid-cols-[380px_1fr] md:gap-8">
        <section className="glass glass-glow flex flex-col items-center p-6 md:p-8">
          <ProgressRing percent={percent} size={220} stroke={16} label="Percentuale della giornata">
            <span className="serif text-5xl text-white md:text-6xl">{percent}%</span>
            <span className="label mt-1 text-center">della giornata</span>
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
            <h2 className="text-lg font-semibold text-white">Task del giorno</h2>
            <span className="chip">{tasks.length} in programma</span>
          </div>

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
                Nessun task per oggi. Scrivi il primo qui sopra.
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
