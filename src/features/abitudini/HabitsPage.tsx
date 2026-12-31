import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import {
  BookOpen,
  Brain,
  Check,
  Droplets,
  Dumbbell,
  Flame,
  Heart,
  Moon,
  Pencil,
  Plus,
  Repeat,
  Trash2,
  X,
  type LucideIcon,
} from 'lucide-react';
import { db } from '../../db';
import type { Habit } from '../../db/types';
import { createId } from '../../lib/id';
import { toISODate, formatShortDate } from '../../lib/date';
import {
  HABIT_COLORS,
  DEFAULT_HABIT_POINTS,
  activeHabits,
  currentWeekDates,
  habitRuleLabel,
  habitStreak,
  isCompletedOn,
  monthMatrix,
  rangeHabitPercent,
  recentCompletions,
  todayHabitStats,
  toggleHabitDate,
  weekHabitBars,
} from '../../lib/habits';
import { ProgressRing } from '../../components/ui/ProgressRing';
import { IconBadge } from '../../components/ui/IconBadge';
import { LineChart } from '../../components/ui/Charts';
import { cn } from '../../lib/cn';

const ICONS: Record<string, LucideIcon> = {
  repeat: Repeat,
  book: BookOpen,
  dumbbell: Dumbbell,
  water: Droplets,
  moon: Moon,
  brain: Brain,
  heart: Heart,
};

const ICON_KEYS = Object.keys(ICONS);
const WEEK_LETTERS = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];
const GREEN = '#34d399';

type Filter = 'all' | 'active' | 'done';
type Range = '1M' | '3M' | '1Y';

interface HabitDraft {
  id?: string;
  name: string;
  mode: 'daily' | 'weekly';
  perWeek: number;
  points: number;
  color: string;
  icon: string;
  archived: boolean;
}

function emptyDraft(): HabitDraft {
  return { name: '', mode: 'daily', perWeek: 3, points: DEFAULT_HABIT_POINTS, color: HABIT_COLORS[0]!, icon: 'repeat', archived: false };
}

function trendPoints(habits: Habit[], today: Date, range: Range): { label: string; value: number }[] {
  const buckets = range === '1M' ? 10 : 12;
  const daysPerBucket = range === '1M' ? 3 : range === '3M' ? 7 : 30;
  const points: { label: string; value: number }[] = [];
  for (let b = buckets - 1; b >= 0; b -= 1) {
    const dates: string[] = [];
    for (let d = 0; d < daysPerBucket; d += 1) {
      const offset = b * daysPerBucket + d;
      const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
      dates.push(toISODate(date));
    }
    const { percent } = rangeHabitPercent(habits, dates);
    const end = new Date(today.getFullYear(), today.getMonth(), today.getDate() - b * daysPerBucket);
    const label =
      range === '1M'
        ? `${end.getDate()}`
        : range === '3M'
          ? `${end.getDate()}/${end.getMonth() + 1}`
          : new Intl.DateTimeFormat('it-IT', { month: 'short' }).format(end).replace('.', '');
    points.push({ label, value: percent });
  }
  return points;
}

export function HabitsPage() {
  const todayDate = useMemo(() => new Date(), []);
  const today = toISODate(todayDate);
  const habits = useLiveQuery(() => db.habits.toArray(), []) ?? [];
  const [filter, setFilter] = useState<Filter>('all');
  const [range, setRange] = useState<Range>('1M');
  const [cursor, setCursor] = useState(() => new Date(todayDate.getFullYear(), todayDate.getMonth(), 1));
  const [draft, setDraft] = useState<HabitDraft | null>(null);

  const week = currentWeekDates(todayDate);
  const lastWeek = week.map((_, i) => {
    const d = new Date(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate() - ((todayDate.getDay() + 6) % 7) - 7 + i);
    return toISODate(d);
  });

  const stats = todayHabitStats(habits, today);
  const thisWeekPast = week.filter((d) => d <= today);
  const thisWeekPercent = rangeHabitPercent(habits, thisWeekPast);
  const lastWeekPercent = rangeHabitPercent(habits, lastWeek);
  const delta = lastWeekPercent.due === 0 ? null : thisWeekPercent.percent - lastWeekPercent.percent;

  const active = activeHabits(habits);
  const maxStreak = active.reduce((max, h) => Math.max(max, habitStreak(h, today)), 0);
  const bars = weekHabitBars(habits, week, today);
  const recent = recentCompletions(habits, 5);

  const sorted = [...habits].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const visible = sorted
    .filter((h) => !h.archivedAt)
    .filter((h) => {
      if (filter === 'all') return true;
      if (filter === 'active') return !h.archivedAt;
      return isCompletedOn(h, today);
    });

  const cells = monthMatrix(cursor.getFullYear(), cursor.getMonth());
  const monthTitle = new Intl.DateTimeFormat('it-IT', { month: 'long', year: 'numeric' }).format(cursor);
  const trend = trendPoints(habits, todayDate, range);

  const startNew = () => setDraft(emptyDraft());
  const startEdit = (habit: Habit) =>
    setDraft({
      id: habit.id,
      name: habit.name,
      mode: habit.perWeek && habit.perWeek < 7 ? 'weekly' : 'daily',
      perWeek: habit.perWeek && habit.perWeek < 7 ? habit.perWeek : 3,
      points: habit.points ?? DEFAULT_HABIT_POINTS,
      color: habit.color ?? HABIT_COLORS[0]!,
      icon: habit.icon && ICONS[habit.icon] ? habit.icon : 'repeat',
      archived: Boolean(habit.archivedAt),
    });

  const saveDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const name = draft.name.trim();
    if (!name) return;
    const nowIso = new Date().toISOString();
    const existing = draft.id ? await db.habits.get(draft.id) : undefined;
    const base: Habit = existing ?? {
      id: createId(),
      name,
      description: '',
      schedule: [1, 2, 3, 4, 5, 6, 7],
      area: 'habits',
      createdAt: nowIso,
      updatedAt: nowIso,
      completedDates: [],
      skipReasons: {},
    };
    const next: Habit = {
      ...base,
      name,
      schedule: [1, 2, 3, 4, 5, 6, 7],
      points: Math.max(1, Math.round(draft.points || DEFAULT_HABIT_POINTS)),
      perWeek: draft.mode === 'weekly' ? Math.max(1, Math.min(6, Math.round(draft.perWeek))) : undefined,
      color: draft.color,
      icon: draft.icon,
      archivedAt: draft.archived && existing ? base.archivedAt ?? nowIso : undefined,
      updatedAt: nowIso,
    };
    await db.habits.put(next);
    setDraft(null);
  };

  const toggleToday = async (habit: Habit) => {
    await db.habits.put(toggleHabitDate(habit, today));
  };

  const removeHabit = async (habit: Habit) => {
    if (typeof window !== 'undefined' && !window.confirm(`Eliminare l'abitudine «${habit.name}»? Lo storico verrà rimosso.`)) return;
    await db.habits.delete(habit.id);
  };

  const dayStatus = (iso: string) => {
    if (iso > today) return 'future' as const;
    let due = 0;
    let done = 0;
    for (const habit of active) {
      const daily = !habit.perWeek || habit.perWeek >= 7;
      if (!daily) continue;
      const weekday = new Date(`${iso}T12:00:00`).getDay();
      const isoWeekday = weekday === 0 ? 7 : weekday;
      const sched = habit.schedule?.length ? habit.schedule : [1, 2, 3, 4, 5, 6, 7];
      if (!sched.includes(isoWeekday)) continue;
      due += 1;
      if ((habit.completedDates ?? []).includes(iso)) done += 1;
    }
    if (due === 0) return 'none' as const;
    if (done === due) return 'full' as const;
    if (done > 0) return 'partial' as const;
    return 'missed' as const;
  };

  return (
    <div className="animate-rise space-y-5 md:space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="label brand-text">Abitudini</p>
          <h1 className="num mt-1 text-[28px] leading-none text-white md:text-[34px]">Le tue abitudini</h1>
          <p className="mt-1.5 text-sm text-muted">Piccole azioni ogni giorno. Lo storico resta sul tuo dispositivo.</p>
        </div>
        <button type="button" onClick={startNew} className="btn-primary">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Nuova abitudine
        </button>
      </header>

      {/* ANELLO + DELTA (mobile e riepilogo) */}
      <section className="card flex items-center gap-5 p-5 lg:hidden" aria-label="Progresso di oggi">
        <div className="w-[128px] shrink-0">
          <ProgressRing percent={stats.percent} size={128} stroke={12} from="#34d399" to="#38bdf8" label="Abitudini di oggi">
            <span className="num text-[28px] leading-none text-white">{stats.percent}%</span>
            <span className="mt-1 text-[11px] font-medium text-muted">
              {stats.done}/{stats.total}
            </span>
          </ProgressRing>
        </div>
        <div>
          <p className="label">Oggi</p>
          <p className="num mt-1 text-[22px] text-white">
            {stats.done}/{stats.total}
          </p>
          {delta !== null ? (
            <p className={cn('mt-1 text-xs font-semibold', delta >= 0 ? 'text-emerald-300' : 'text-rose-300')}>
              {delta >= 0 ? '+' : ''}
              {delta}% rispetto alla settimana scorsa
            </p>
          ) : (
            <p className="mt-1 text-xs text-muted">Nessun dato della settimana scorsa</p>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.6fr_1fr] lg:gap-6">
        {/* ELENCO */}
        <div className="space-y-5 md:space-y-6">
          <section className="card p-4 md:p-6" aria-label="Elenco abitudini">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-1.5 rounded-full border border-white/10 bg-white/[0.03] p-1" role="group" aria-label="Filtra abitudini">
                {(
                  [
                    ['all', 'Tutte'],
                    ['active', 'Attive'],
                    ['done', 'Completate'],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setFilter(value)}
                    aria-pressed={filter === value}
                    className={cn(
                      'rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors',
                      filter === value ? 'brand-gradient text-white' : 'text-muted hover:text-ink',
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <span className="text-xs text-muted">{visible.length} voci</span>
            </div>

            <ul className="mt-4 space-y-2.5">
              {visible.length === 0 && (
                <li className="rounded-2xl border border-dashed border-white/10 px-5 py-10 text-center text-sm text-muted">
                  {habits.length === 0
                    ? 'Nessuna abitudine ancora. Tocca «Nuova abitudine» e aggiungi la prima.'
                    : 'Nessuna abitudine in questo filtro.'}
                </li>
              )}
              {visible.map((habit) => {
                const icon = ICONS[habit.icon ?? 'repeat'] ?? Repeat;
                const color = habit.color ?? HABIT_COLORS[0]!;
                const doneToday = isCompletedOn(habit, today);
                const streak = habitStreak(habit, today);
                return (
                  <li
                    key={habit.id}
                    className="group flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.03] px-3.5 py-3 transition-colors hover:border-white/15"
                  >
                    <IconBadge icon={icon} color={color} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-semibold text-white">{habit.name}</p>
                      <p className="mt-0.5 flex items-center gap-2 text-[12px] text-muted">
                        <span>{habitRuleLabel(habit)}</span>
                        {streak > 0 && (
                          <span className="inline-flex items-center gap-1 font-semibold text-orange-300">
                            <Flame className="h-3.5 w-3.5" fill="currentColor" strokeWidth={1.5} aria-hidden="true" />
                            {streak}
                          </span>
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => startEdit(habit)}
                      aria-label={`Modifica abitudine ${habit.name}`}
                      className="rounded-full p-2 text-muted transition-colors hover:bg-white/10 hover:text-white"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void removeHabit(habit)}
                      aria-label={`Elimina abitudine ${habit.name}`}
                      className="rounded-full p-2 text-muted transition-colors hover:bg-white/10 hover:text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void toggleToday(habit)}
                      aria-label={doneToday ? `Togli spunta di oggi: ${habit.name}` : `Spunta oggi: ${habit.name}`}
                      aria-pressed={doneToday}
                      className={cn(
                        'flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all active:scale-90',
                        doneToday
                          ? 'border-transparent bg-emerald-400 text-slate-950 shadow-[0_0_16px_rgba(52,211,153,0.6)]'
                          : 'border-white/25 text-transparent hover:border-emerald-300',
                      )}
                    >
                      <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* CALENDARIO */}
          <section className="card p-4 md:p-6" aria-label="Calendario abitudini">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[17px] font-bold text-white md:text-lg">Calendario abitudini</h2>
              <span className="text-xs font-medium capitalize text-muted">{monthTitle}</span>
            </div>
            <div className="mt-4 grid grid-cols-7 gap-1.5 text-center text-[10px] font-semibold uppercase tracking-wide text-muted">
              {WEEK_LETTERS.map((d, i) => (
                <span key={i}>{d}</span>
              ))}
            </div>
            <div className="mt-1.5 grid grid-cols-7 gap-1.5">
              {cells.map((iso, i) => {
                if (!iso) return <span key={`empty-${i}`} />;
                const status = dayStatus(iso);
                const day = Number(iso.slice(8, 10));
                return (
                  <span
                    key={iso}
                    title={formatShortDate(iso)}
                    className={cn(
                      'relative flex aspect-square items-center justify-center rounded-xl text-xs font-medium',
                      status === 'full' && 'bg-emerald-400/90 text-slate-950 shadow-[0_0_12px_rgba(52,211,153,0.45)]',
                      status === 'partial' && 'bg-emerald-400/20 text-emerald-200',
                      status === 'missed' && 'bg-white/[0.04] text-muted',
                      status === 'none' && 'bg-white/[0.03] text-muted/70',
                      status === 'future' && 'bg-white/[0.02] text-muted/40',
                      iso === today && 'ring-2 ring-white/60',
                    )}
                  >
                    {day}
                    {status === 'full' && (
                      <Check className="absolute right-0.5 top-0.5 h-2.5 w-2.5" strokeWidth={3.5} aria-hidden="true" />
                    )}
                    {status === 'partial' && (
                      <span className="absolute bottom-1 h-1 w-1 rounded-full bg-emerald-300" aria-hidden="true" />
                    )}
                    {status === 'missed' && <span className="absolute bottom-1 h-1 w-1 rounded-full bg-white/25" aria-hidden="true" />}
                  </span>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] text-muted">Verde pieno: tutte le abitudini del giorno fatte.</p>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
                  className="rounded-full px-2.5 py-1 text-xs text-muted hover:bg-white/10 hover:text-white"
                  aria-label="Mese precedente"
                >
                  ‹
                </button>
                <button
                  type="button"
                  onClick={() => setCursor(new Date(todayDate.getFullYear(), todayDate.getMonth(), 1))}
                  className="rounded-full px-2.5 py-1 text-xs text-muted hover:bg-white/10 hover:text-white"
                >
                  Oggi
                </button>
                <button
                  type="button"
                  onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
                  className="rounded-full px-2.5 py-1 text-xs text-muted hover:bg-white/10 hover:text-white"
                  aria-label="Mese successivo"
                >
                  ›
                </button>
              </div>
            </div>
          </section>

          {/* ANDAMENTO */}
          <section className="card p-4 md:p-6" aria-label="Andamento abitudini">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[17px] font-bold text-white md:text-lg">Andamento</h2>
              <div className="flex gap-1" role="group" aria-label="Periodo andamento">
                {(['1M', '3M', '1Y'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRange(r)}
                    aria-pressed={range === r}
                    className={cn(
                      'rounded-full px-3 py-1 text-xs font-semibold transition-colors',
                      range === r ? 'brand-gradient text-white' : 'text-muted hover:text-ink',
                    )}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-3">
              <LineChart points={trend} height={150} color={GREEN} unit="%" max={100} ariaLabel="Andamento completamento abitudini" />
            </div>
          </section>
        </div>

        {/* COLONNA DESTRA */}
        <div className="hidden flex-col gap-5 md:gap-6 lg:flex">
          <section className="card p-5 md:p-6" aria-label="Streak attuale">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-400/15 text-orange-400 shadow-[0_0_20px_-6px_rgba(251,146,60,0.8)]">
                <Flame className="h-6 w-6" fill="currentColor" strokeWidth={1.5} aria-hidden="true" />
              </span>
              <div>
                <p className="label">Streak attuale</p>
                <p className="num text-[30px] leading-none text-white">
                  {maxStreak} <span className="text-sm font-semibold text-muted">{maxStreak === 1 ? 'giorno' : 'giorni'}</span>
                </p>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-7 gap-1.5">
              {bars.map((bar, i) => (
                <div key={bar.date} className="flex flex-col items-center gap-1.5">
                  <div className="flex h-16 w-full items-end overflow-hidden rounded-lg bg-white/[0.05]">
                    <div
                      className={cn('w-full rounded-lg', bar.date === today && 'ring-1 ring-white/50')}
                      style={{
                        height: `${bar.future ? 4 : Math.max(6, bar.percent)}%`,
                        background: bar.future || bar.percent === 0 ? 'rgb(var(--c-white) / 0.10)' : GREEN,
                        boxShadow: bar.percent > 0 ? '0 0 10px rgba(52,211,153,0.5)' : undefined,
                      }}
                      title={`${formatShortDate(bar.date)}: ${bar.percent}%`}
                    />
                  </div>
                  <span className="text-[10px] font-semibold text-muted">{WEEK_LETTERS[i]}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="card flex flex-col items-center p-5 md:p-6" aria-label="Progresso generale">
            <h2 className="self-start text-[17px] font-bold text-white md:text-lg">Progresso generale</h2>
            <div className="mt-3 w-[180px]">
              <ProgressRing percent={stats.percent} size={180} stroke={14} from="#34d399" to="#38bdf8" label="Progresso generale di oggi">
                <span className="num text-[38px] leading-none text-white">{stats.percent}%</span>
                <span className="mt-1 text-xs font-medium text-muted">
                  {stats.done}/{stats.total} oggi
                </span>
              </ProgressRing>
            </div>
            {delta !== null ? (
              <p className={cn('mt-4 text-center text-xs font-semibold', delta >= 0 ? 'text-emerald-300' : 'text-rose-300')}>
                {delta >= 0 ? '+' : ''}
                {delta}% rispetto alla scorsa settimana
              </p>
            ) : (
              <p className="mt-4 text-center text-xs text-muted">Nessun dato della scorsa settimana</p>
            )}
          </section>

          <section className="card p-5 md:p-6" aria-label="Attività recente">
            <h2 className="text-[17px] font-bold text-white md:text-lg">Attività recente</h2>
            <ul className="mt-3 space-y-2">
              {recent.length === 0 && <li className="py-4 text-center text-sm text-muted">Nessuna spunta ancora.</li>}
              {recent.map((item) => (
                <li key={`${item.habit.id}-${item.date}`} className="flex items-center gap-3 rounded-xl bg-white/[0.04] px-3 py-2">
                  <span
                    className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-400/90 text-slate-950"
                    aria-hidden="true"
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm text-white">{item.habit.name}</span>
                  <span className="text-[11px] text-muted">{formatShortDate(item.date)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      {/* FORM NUOVA / MODIFICA */}
      {draft && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm md:items-center md:p-6"
          role="presentation"
          onClick={() => setDraft(null)}
        >
          <div
            className="card animate-rise max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl p-5 md:rounded-3xl md:p-6"
            role="dialog"
            aria-modal="true"
            aria-label={draft.id ? 'Modifica abitudine' : 'Nuova abitudine'}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-lg font-bold text-white">{draft.id ? 'Modifica abitudine' : 'Nuova abitudine'}</h2>
              <button
                type="button"
                onClick={() => setDraft(null)}
                aria-label="Chiudi"
                className="rounded-full p-2 text-muted hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={saveDraft} className="mt-4 space-y-4">
              <label className="flex flex-col gap-1.5 text-xs text-muted">
                Nome
                <input
                  className="field"
                  placeholder="Es. Leggere 20 minuti"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  autoFocus
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5 text-xs text-muted">
                  Regola
                  <select
                    className="field"
                    value={draft.mode}
                    onChange={(e) => setDraft({ ...draft, mode: e.target.value as 'daily' | 'weekly' })}
                  >
                    <option value="daily">Ogni giorno</option>
                    <option value="weekly">N volte a settimana</option>
                  </select>
                </label>
                {draft.mode === 'weekly' ? (
                  <label className="flex flex-col gap-1.5 text-xs text-muted">
                    Volte a settimana
                    <input
                      className="field"
                      type="number"
                      min={1}
                      max={6}
                      value={draft.perWeek}
                      onChange={(e) => setDraft({ ...draft, perWeek: Number(e.target.value) })}
                    />
                  </label>
                ) : (
                  <label className="flex flex-col gap-1.5 text-xs text-muted">
                    Punti per spunta
                    <input
                      className="field"
                      type="number"
                      min={1}
                      max={100}
                      value={draft.points}
                      onChange={(e) => setDraft({ ...draft, points: Number(e.target.value) })}
                    />
                  </label>
                )}
              </div>

              <div>
                <p className="text-xs text-muted">Colore</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {HABIT_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setDraft({ ...draft, color })}
                      aria-label={`Colore ${color}`}
                      aria-pressed={draft.color === color}
                      className={cn(
                        'h-8 w-8 rounded-full transition-transform',
                        draft.color === color && 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-[rgb(var(--c-card))]',
                      )}
                      style={{ background: color }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs text-muted">Icona</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ICON_KEYS.map((key) => {
                    const Icon = ICONS[key]!;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setDraft({ ...draft, icon: key })}
                        aria-label={`Icona ${key}`}
                        aria-pressed={draft.icon === key}
                        className={cn(
                          'flex h-10 w-10 items-center justify-center rounded-xl border transition-colors',
                          draft.icon === key
                            ? 'border-white/50 bg-white/10 text-white'
                            : 'border-white/10 bg-white/[0.03] text-muted hover:text-white',
                        )}
                      >
                        <Icon className="h-5 w-5" fill="currentColor" strokeWidth={1.5} aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              </div>

              {draft.id && (
                <label className="flex items-center gap-2 text-sm text-white/85">
                  <input
                    type="checkbox"
                    checked={draft.archived}
                    onChange={(e) => setDraft({ ...draft, archived: e.target.checked })}
                    className="h-4 w-4 accent-violet-500"
                  />
                  Archiviata (nascosta ma storico conservato)
                </label>
              )}

              <div className="flex gap-2 pt-2">
                <button type="submit" className="btn-primary flex-1">
                  Salva abitudine
                </button>
                <button type="button" onClick={() => setDraft(null)} className="btn-ghost">
                  Annulla
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default HabitsPage;
