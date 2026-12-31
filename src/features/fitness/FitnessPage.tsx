import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useRef, useState } from 'react';
import {
  Download,
  Dumbbell,
  Flame,
  Pencil,
  Plus,
  Target,
  Trash2,
  Upload,
  X,
  type LucideIcon,
} from 'lucide-react';
import { db } from '../../db';
import type { TrainingSession, WorkoutKind } from '../../db/nuovi-tipi';
import { getSetting, setSetting } from '../../db/settings';
import { createId } from '../../lib/id';
import { formatShortDate, toISODate } from '../../lib/date';
import { workoutStreak } from '../../lib/stats';
import { currentWeekDates } from '../../lib/habits';
import { MiniBars } from '../../components/ui/Charts';
import { IconBadge } from '../../components/ui/IconBadge';
import { cn } from '../../lib/cn';

const KINDS: WorkoutKind[] = ['Palestra', 'Corsa', 'Calisthenics', 'Casa', 'Bici', 'Altro'];
const DIFFICULTIES: { value: 'easy' | 'medium' | 'hard'; label: string }[] = [
  { value: 'easy', label: 'Facile' },
  { value: 'medium', label: 'Media' },
  { value: 'hard', label: 'Difficile' },
];
const VIOLET = '#a78bfa';
const GREEN = '#34d399';

interface FitnessGoals {
  workoutsPerWeek: number;
  minutesPerWeek: number;
}

const DEFAULT_GOALS: FitnessGoals = { workoutsPerWeek: 4, minutesPerWeek: 150 };

function parseCsv(text: string): Omit<TrainingSession, 'id' | 'createdAt'>[] {
  const rows = text
    .split(/\r?\n/)
    .map((r) => r.trim())
    .filter(Boolean);
  const result: Omit<TrainingSession, 'id' | 'createdAt'>[] = [];
  for (const row of rows) {
    const cols = row.split(/[;,]/).map((c) => c.trim());
    if (cols.length < 3) continue;
    const [date, kindRaw, durationRaw] = cols;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? '')) continue;
    const durationMin = Number(durationRaw);
    if (!Number.isFinite(durationMin) || durationMin <= 0) continue;
    const kind = KINDS.includes(kindRaw as WorkoutKind) ? (kindRaw as WorkoutKind) : 'Altro';
    result.push({ date: date!, kind, durationMin: Math.round(durationMin) });
  }
  return result;
}

interface SessionDraft {
  id?: string;
  kind: WorkoutKind;
  duration: string;
  date: string;
  difficulty: '' | 'easy' | 'medium' | 'hard';
  kcal: string;
  notes: string;
}

function difficultyLabel(value?: string): string {
  return DIFFICULTIES.find((d) => d.value === value)?.label ?? '—';
}

function GoalBar({ label, value, target, unit, color }: { label: string; value: number; target: number; unit: string; color: string }) {
  const percent = target > 0 ? Math.min(100, Math.round((value / target) * 100)) : 0;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm text-white">{label}</span>
        <span className="text-xs font-semibold text-muted">
          {value} / {target} {unit}
        </span>
      </div>
      <div className="progress-track mt-2">
        <div
          className="progress-fill"
          style={{ width: `${percent}%`, background: color, boxShadow: `0 0 12px ${color}99` }}
        />
      </div>
    </div>
  );
}

function SummaryTile({ icon, color, label, value }: { icon: LucideIcon; color: string; label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white/[0.04] p-3">
      <IconBadge icon={icon} color={color} size="sm" />
      <p className="num mt-2 text-[22px] leading-none text-white">{value}</p>
      <p className="mt-1 text-[11px] font-medium uppercase tracking-wide text-muted">{label}</p>
    </div>
  );
}

export function FitnessPage() {
  const today = useMemo(() => new Date(), []);
  const todayIso = toISODate(today);
  const sessions = useLiveQuery(() => db.sessions.toArray(), []) ?? [];
  const savedGoals = useLiveQuery(() => getSetting<FitnessGoals>('fitness.goals'), []);
  const goals: FitnessGoals =
    savedGoals && typeof savedGoals === 'object'
      ? { ...DEFAULT_GOALS, ...savedGoals }
      : DEFAULT_GOALS;

  const [draft, setDraft] = useState<SessionDraft | null>(null);
  const [editingGoals, setEditingGoals] = useState(false);
  const [goalDraft, setGoalDraft] = useState<FitnessGoals>(goals);
  const [message, setMessage] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const streak = workoutStreak(sessions, today);
  const todaySessions = sessions.filter((s) => s.date === todayIso);
  const minutesToday = todaySessions.reduce((sum, s) => sum + s.durationMin, 0);
  const kcalToday = todaySessions.reduce((sum, s) => sum + (typeof s.kcal === 'number' ? s.kcal : 0), 0);
  const hasKcal = todaySessions.some((s) => typeof s.kcal === 'number');
  const difficultyToday = todaySessions.find((s) => s.difficulty)?.difficulty;

  const week = currentWeekDates(today);
  const weekMinutes = week.map((date, i) => {
    const minutes = sessions.filter((s) => s.date === date).reduce((sum, s) => sum + s.durationMin, 0);
    return { label: ['L', 'M', 'M', 'G', 'V', 'S', 'D'][i] ?? '', value: minutes, highlight: date === todayIso };
  });
  const totalWeekMinutes = weekMinutes.reduce((sum, d) => sum + d.value, 0);
  const workoutsThisWeek = new Set(sessions.filter((s) => week.includes(s.date)).map((s) => s.date)).size;

  const recent = [...sessions]
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
    .slice(0, 12);

  const startNew = () =>
    setDraft({ kind: 'Palestra', duration: '60', date: todayIso, difficulty: 'medium', kcal: '', notes: '' });

  const startEdit = (s: TrainingSession) =>
    setDraft({
      id: s.id,
      kind: s.kind,
      duration: String(s.durationMin),
      date: s.date,
      difficulty: s.difficulty ?? '',
      kcal: typeof s.kcal === 'number' ? String(s.kcal) : '',
      notes: s.notes ?? '',
    });

  const saveDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const durationMin = Number(draft.duration);
    if (!Number.isFinite(durationMin) || durationMin <= 0 || !draft.date) return;
    const kcal = draft.kcal.trim() === '' ? undefined : Number(draft.kcal);
    const existing = draft.id ? sessions.find((s) => s.id === draft.id) : undefined;
    const session: TrainingSession = {
      id: existing?.id ?? createId(),
      date: draft.date,
      kind: draft.kind,
      durationMin: Math.round(durationMin),
      difficulty: draft.difficulty || undefined,
      kcal: kcal !== undefined && Number.isFinite(kcal) && kcal >= 0 ? Math.round(kcal) : undefined,
      notes: draft.notes.trim() || undefined,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };
    await db.sessions.put(session);
    setDraft(null);
  };

  const saveGoals = async (e: React.FormEvent) => {
    e.preventDefault();
    await setSetting('fitness.goals', {
      workoutsPerWeek: Math.max(1, Math.round(goalDraft.workoutsPerWeek)),
      minutesPerWeek: Math.max(10, Math.round(goalDraft.minutesPerWeek)),
    });
    setEditingGoals(false);
  };

  const exportCsv = () => {
    const header = 'data;tipo;durata_min';
    const lines = [...sessions]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((s) => `${s.date};${s.kind};${s.durationMin}`);
    const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mylife-fitness.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const importCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseCsv(text);
    if (parsed.length === 0) {
      setMessage('Nessuna riga valida nel CSV. Formato atteso: data;tipo;durata_min');
      return;
    }
    const now = new Date().toISOString();
    await db.sessions.bulkPut(parsed.map((row) => ({ ...row, id: createId(), createdAt: now })));
    setMessage(`Importati ${parsed.length} allenamenti da CSV.`);
    e.target.value = '';
  };

  return (
    <div className="animate-rise space-y-5 md:space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="label brand-text">Fitness</p>
          <h1 className="num mt-1 text-[28px] leading-none text-white md:text-[34px]">Allenamento</h1>
          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted">
            <Flame className="h-4 w-4 text-orange-400" fill="currentColor" strokeWidth={1.5} aria-hidden="true" />
            {streak} {streak === 1 ? 'giorno' : 'giorni'} di fila
          </p>
        </div>
        <button type="button" onClick={startNew} className="btn-primary">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Inizia allenamento
        </button>
      </header>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.2fr_1fr] lg:gap-6">
        <div className="space-y-5 md:space-y-6">
          {/* ALLENAMENTO DI OGGI */}
          <section className="card p-4 md:p-6" aria-label="Allenamento di oggi">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <IconBadge icon={Dumbbell} color={VIOLET} size="lg" />
                <div>
                  <p className="label">Allenamento di oggi</p>
                  <p className="num mt-1 text-[32px] leading-none text-white">
                    {minutesToday > 0 ? `${minutesToday} min` : '—'}
                  </p>
                </div>
              </div>
              <span
                className={cn(
                  'rounded-full px-3 py-1 text-xs font-semibold',
                  minutesToday > 0 ? 'bg-emerald-400/15 text-emerald-300' : 'bg-white/[0.06] text-muted',
                )}
              >
                {minutesToday > 0 ? 'Completato' : 'Da fare'}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2.5">
              <SummaryTile icon={Flame} color="#fb923c" label="Kcal" value={hasKcal ? String(kcalToday) : '—'} />
              <SummaryTile icon={Dumbbell} color={VIOLET} label="Durata" value={minutesToday > 0 ? `${minutesToday} min` : '—'} />
              <SummaryTile icon={Target} color={GREEN} label="Difficoltà" value={difficultyLabel(difficultyToday)} />
            </div>

            {todaySessions.length > 0 && (
              <ul className="mt-4 space-y-2">
                {todaySessions.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-2 rounded-2xl bg-white/[0.04] px-3.5 py-2.5 text-sm">
                    <span className="text-white">
                      {s.kind} <span className="text-muted">· {s.durationMin} min</span>
                    </span>
                    {s.notes && <span className="truncate text-xs text-muted">{s.notes}</span>}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* GRAFICO SETTIMANALE */}
          <section className="card p-4 md:p-6" aria-label="Grafico settimanale">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[17px] font-bold text-white md:text-lg">Questa settimana</h2>
              <span className="text-xs font-medium text-muted">{totalWeekMinutes} min totali</span>
            </div>
            <div className="mt-4">
              <MiniBars values={weekMinutes} max={60} color={VIOLET} ariaLabel="Minuti di allenamento di questa settimana" />
            </div>
            <p className="mt-2 text-[11px] text-muted">Minuti di allenamento per giorno (Lun-Dom).</p>
          </section>

          {/* ELENCO ALLENAMENTI */}
          <section className="card p-4 md:p-6" aria-label="Ultimi allenamenti">
            <h2 className="text-[17px] font-bold text-white md:text-lg">Ultimi allenamenti</h2>
            <ul className="mt-3 space-y-2">
              {recent.length === 0 && (
                <li className="rounded-2xl border border-dashed border-white/10 px-4 py-8 text-center text-sm text-muted">
                  Nessun allenamento registrato. Tocca «Inizia allenamento» per aggiungere il primo.
                </li>
              )}
              {recent.map((s) => (
                <li key={s.id} className="group flex items-center gap-3 rounded-2xl bg-white/[0.04] px-3.5 py-3">
                  <IconBadge icon={Dumbbell} color={VIOLET} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-white">
                      {s.kind} <span className="font-normal text-muted">· {s.durationMin} min</span>
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted">
                      {formatShortDate(s.date)}
                      {s.difficulty ? ` · ${difficultyLabel(s.difficulty)}` : ''}
                      {typeof s.kcal === 'number' ? ` · ${s.kcal} kcal` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => startEdit(s)}
                    aria-label={`Modifica allenamento ${s.kind} del ${s.date}`}
                    className="rounded-full p-2 text-muted transition-colors hover:bg-white/10 hover:text-white"
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void db.sessions.delete(s.id)}
                    aria-label={`Elimina allenamento ${s.kind} del ${s.date}`}
                    className="rounded-full p-2 text-muted transition-colors hover:bg-white/10 hover:text-rose-300"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="space-y-5 md:space-y-6">
          {/* OBIETTIVI */}
          <section className="card p-4 md:p-6" aria-label="Obiettivi fitness">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[17px] font-bold text-white md:text-lg">Obiettivi</h2>
              <button
                type="button"
                onClick={() => {
                  setGoalDraft(goals);
                  setEditingGoals((v) => !v);
                }}
                className="text-xs font-semibold brand-text"
              >
                {editingGoals ? 'Chiudi' : 'Modifica'}
              </button>
            </div>

            {editingGoals ? (
              <form onSubmit={saveGoals} className="mt-4 space-y-3">
                <label className="flex flex-col gap-1.5 text-xs text-muted">
                  Allenamenti a settimana
                  <input
                    className="field"
                    type="number"
                    min={1}
                    max={7}
                    value={goalDraft.workoutsPerWeek}
                    onChange={(e) => setGoalDraft({ ...goalDraft, workoutsPerWeek: Number(e.target.value) })}
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-xs text-muted">
                  Minuti a settimana
                  <input
                    className="field"
                    type="number"
                    min={10}
                    step={10}
                    value={goalDraft.minutesPerWeek}
                    onChange={(e) => setGoalDraft({ ...goalDraft, minutesPerWeek: Number(e.target.value) })}
                  />
                </label>
                <button type="submit" className="btn-primary w-full">
                  Salva obiettivi
                </button>
              </form>
            ) : (
              <div className="mt-4 space-y-4">
                <GoalBar label="Allenamenti" value={workoutsThisWeek} target={goals.workoutsPerWeek} unit="giorni" color={VIOLET} />
                <GoalBar label="Minuti di allenamento" value={totalWeekMinutes} target={goals.minutesPerWeek} unit="min" color={GREEN} />
                <GoalBar label="Serie di giorni" value={streak} target={7} unit="giorni" color="#fb923c" />
              </div>
            )}
          </section>

          {/* CSV */}
          <section className="card p-4 md:p-6" aria-label="Import e export CSV">
            <h2 className="text-[17px] font-bold text-white md:text-lg">Import / Export CSV</h2>
            <p className="mt-1 text-xs text-muted">
              Formato: <code className="brand-text">data;tipo;durata_min</code> (es. 2027-01-05;Palestra;60).
            </p>
            {message && <p className="mt-2 text-xs brand-text">{message}</p>}
            <div className="mt-3 flex gap-2">
              <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={importCsv} />
              <button type="button" className="btn-ghost flex-1" onClick={() => fileRef.current?.click()}>
                <Upload className="h-4 w-4" aria-hidden="true" />
                Importa CSV
              </button>
              <button type="button" className="btn-ghost flex-1" onClick={exportCsv} disabled={sessions.length === 0}>
                <Download className="h-4 w-4" aria-hidden="true" />
                Esporta CSV
              </button>
            </div>
          </section>
        </div>
      </div>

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
            aria-label={draft.id ? 'Modifica allenamento' : 'Nuovo allenamento'}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-lg font-bold text-white">{draft.id ? 'Modifica allenamento' : 'Nuovo allenamento'}</h2>
              <button
                type="button"
                onClick={() => setDraft(null)}
                aria-label="Chiudi"
                className="rounded-full p-2 text-muted hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={saveDraft} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5 text-xs text-muted">
                  Tipo
                  <select className="field" value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value as WorkoutKind })}>
                    {KINDS.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1.5 text-xs text-muted">
                  Durata (min)
                  <input
                    className="field"
                    type="number"
                    min={1}
                    value={draft.duration}
                    onChange={(e) => setDraft({ ...draft, duration: e.target.value })}
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-xs text-muted">
                  Data
                  <input className="field" type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} />
                </label>
                <label className="flex flex-col gap-1.5 text-xs text-muted">
                  Difficoltà
                  <select
                    className="field"
                    value={draft.difficulty}
                    onChange={(e) => setDraft({ ...draft, difficulty: e.target.value as SessionDraft['difficulty'] })}
                  >
                    <option value="">Non indicata</option>
                    {DIFFICULTIES.map((d) => (
                      <option key={d.value} value={d.value}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="col-span-2 flex flex-col gap-1.5 text-xs text-muted">
                  Kcal (facoltative, solo se le conosci)
                  <input
                    className="field"
                    type="number"
                    min={0}
                    placeholder="Es. 350"
                    value={draft.kcal}
                    onChange={(e) => setDraft({ ...draft, kcal: e.target.value })}
                  />
                </label>
                <label className="col-span-2 flex flex-col gap-1.5 text-xs text-muted">
                  Note (facoltative)
                  <input
                    className="field"
                    placeholder="Es. gambe e addome"
                    value={draft.notes}
                    onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                  />
                </label>
              </div>
              <div className="flex gap-2 pt-2">
                <button type="submit" className="btn-primary flex-1">
                  Salva allenamento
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

export default FitnessPage;
