import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { getSetting, setSetting } from '../../db/settings';
import { createId } from '../../lib/id';
import { toISODate } from '../../lib/date';
import { cn } from '../../lib/cn';
import { ProgressRing } from '../../components/ui/ProgressRing';
import {
  normalizeCounters,
  toggleCounterDay,
  weekDates,
  withoutStreak,
  type WithoutCounter,
} from '../../lib/withoutDays';

const WEEKDAY_LETTERS = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];
const STREAK_GOAL = 30;

/** Scheda della Home: contatori "Giorni senza" con serie, settimana e gestione. */
export function WithoutDays() {
  const setting = useLiveQuery(() => getSetting<unknown>('senza.counters'), []);
  const counters = normalizeCounters(setting);
  const [name, setName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  const now = new Date();
  const today = toISODate(now);
  const week = weekDates(now);

  const save = async (next: WithoutCounter[]) => {
    await setSetting('senza.counters', next);
  };

  const addCounter = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) return;
    await save([...counters, { id: createId(), name: clean, days: [], createdAt: now.toISOString() }]);
    setName('');
  };

  const toggleDay = async (counter: WithoutCounter, date: string) => {
    await save(counters.map((c) => (c.id === counter.id ? toggleCounterDay(c, date) : c)));
  };

  const startEdit = (counter: WithoutCounter) => {
    setEditingId(counter.id);
    setEditName(counter.name);
  };

  const saveEdit = async (counter: WithoutCounter) => {
    const clean = editName.trim();
    if (clean) {
      await save(counters.map((c) => (c.id === counter.id ? { ...c, name: clean } : c)));
    }
    setEditingId(null);
    setEditName('');
  };

  const removeCounter = async (id: string) => {
    await save(counters.filter((c) => c.id !== id));
    if (editingId === id) setEditingId(null);
  };

  return (
    <section
      className="glass mt-6 w-full max-w-[520px] animate-fade-in p-4 md:mt-8 md:p-5"
      style={{ animationDelay: '520ms' }}
      aria-label="Giorni senza"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[10px] font-semibold uppercase tracking-[0.28em] text-muted">Giorni senza</h2>
        <p className="text-[10px] uppercase tracking-[0.16em] text-muted/80">
          {counters.length} {counters.length === 1 ? 'contatore' : 'contatori'}
        </p>
      </div>

      <form onSubmit={addCounter} className="mt-3 flex flex-col gap-2.5 md:flex-row md:items-center md:gap-3">
        <label className="sr-only" htmlFor="without-add">
          Cosa vuoi evitare
        </label>
        <input
          id="without-add"
          className="field w-full md:flex-1"
          placeholder="Cosa vuoi evitare? Es. social, zuccheri, dolci"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="off"
        />
        <button type="submit" className="btn-primary shrink-0">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Aggiungi
        </button>
      </form>

      {counters.length === 0 && (
        <p className="mt-4 rounded-2xl border border-dashed border-white/10 px-4 py-5 text-center text-xs text-muted">
          Nessun contatore. Scrivi una cosa da evitare qui sopra.
        </p>
      )}

      <ul className="mt-4 space-y-3">
        {counters.map((counter) => {
          const streak = withoutStreak(counter.days, now);
          const doneToday = counter.days.includes(today);
          const percent = Math.min(100, Math.round((streak / STREAK_GOAL) * 100));
          const editing = editingId === counter.id;
          return (
            <li key={counter.id} className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4">
              <div className="flex items-center gap-4">
                <div className="w-[68px] shrink-0">
                  <ProgressRing
                    percent={percent}
                    size={68}
                    stroke={6}
                    from="#22d3ee"
                    to="#a78bfa"
                    label={`Serie di ${counter.name}: ${streak} giorni`}
                  >
                    <span className="serif text-2xl leading-none text-white">{streak}</span>
                  </ProgressRing>
                </div>

                <div className="min-w-0 flex-1">
                  {editing ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void saveEdit(counter);
                      }}
                      className="flex items-center gap-1.5"
                    >
                      <label className="sr-only" htmlFor={`edit-without-${counter.id}`}>
                        Nuovo nome per {counter.name}
                      </label>
                      <input
                        id={`edit-without-${counter.id}`}
                        className="field min-h-[36px] flex-1 py-1.5"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        autoFocus
                      />
                      <button
                        type="submit"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-cyan-300 hover:bg-white/20"
                        aria-label="Salva nome"
                      >
                        <Check className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted hover:bg-white/10"
                        aria-label="Annulla modifica"
                        onClick={() => setEditingId(null)}
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </form>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="min-w-0 flex-1 truncate text-base font-medium text-white">{counter.name}</span>
                      <button
                        type="button"
                        onClick={() => startEdit(counter)}
                        className="p-1.5 text-muted/60 transition-colors hover:text-cyan-300"
                        aria-label={`Modifica contatore ${counter.name}`}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeCounter(counter.id)}
                        className="p-1.5 text-muted/60 transition-colors hover:text-rose-300"
                        aria-label={`Elimina contatore ${counter.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                  <p className="mt-0.5 text-[10px] uppercase tracking-[0.16em] text-muted">
                    {streak === 1 ? 'giorno di fila' : 'giorni di fila'} · oggi {doneToday ? 'fatto' : 'da segnare'}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-2">
                <div className="flex flex-1 items-center justify-between gap-1.5">
                  {week.map((date, i) => {
                    const future = date > today;
                    const checked = counter.days.includes(date);
                    const isToday = date === today;
                    const weekdayLetter = WEEKDAY_LETTERS[i] ?? '';
                    return (
                      <button
                        key={date}
                        type="button"
                        disabled={future}
                        onClick={() => void toggleDay(counter, date)}
                        aria-label={`${counter.name}: ${date === today ? 'oggi' : date}${checked ? ', superato' : ', non segnato'}`}
                        aria-pressed={checked}
                        className={cn(
                          'flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-semibold transition-all',
                          checked
                            ? 'bg-gradient-to-br from-cyan-400 to-violet-500 text-white shadow-glow-cyan'
                            : 'border border-white/10 bg-white/[0.03] text-muted',
                          future && 'cursor-default opacity-30',
                          isToday && !checked && 'border-cyan-300/60 text-cyan-200',
                        )}
                      >
                        {weekdayLetter}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => void toggleDay(counter, today)}
                aria-pressed={doneToday}
                aria-label={`Oggi ho resistito: ${counter.name}`}
                className={cn(
                  'mt-3 flex min-h-[40px] w-full items-center justify-center gap-2 rounded-full text-xs font-semibold transition-all active:scale-[0.98]',
                  doneToday
                    ? 'border border-cyan-300/50 bg-cyan-400/15 text-cyan-200'
                    : 'border border-white/10 bg-white/5 text-ink hover:border-cyan-300/50 hover:bg-white/10',
                )}
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                {doneToday ? 'Fatto oggi · togli' : 'Oggi ho resistito'}
              </button>
            </li>
          );
        })}
      </ul>

      <p className="mt-3 text-[11px] leading-relaxed text-muted">
        Tocca il giorno quando hai resistito. Se salti un giorno, il contatore torna a zero.
      </p>
    </section>
  );
}

export default WithoutDays;
