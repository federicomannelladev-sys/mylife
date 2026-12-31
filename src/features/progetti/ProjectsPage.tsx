import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import { CalendarDays, Check, ListTodo, Plus, Trash2 } from 'lucide-react';
import { db } from '../../db';
import type { Plan, ProjectStep } from '../../db/nuovi-tipi';
import { createId } from '../../lib/id';
import { formatShortDate } from '../../lib/date';
import { countdownLabel, daysUntil } from '../../lib/stats';
import { cn } from '../../lib/cn';

const BAR_COLORS = ['#a78bfa', '#38bdf8', '#f472b6', '#34d399', '#fb923c'];

function CoverArt({ color, seed }: { color: string; seed: number }) {
  const id = `cover-${seed}`;
  return (
    <svg viewBox="0 0 400 150" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.55" />
          <stop offset="100%" stopColor="#140e2c" stopOpacity="0.25" />
        </linearGradient>
        <linearGradient id={`${id}-m1`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.75" />
          <stop offset="100%" stopColor={color} stopOpacity="0.15" />
        </linearGradient>
        <linearGradient id={`${id}-m2`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e1542" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#0b0718" stopOpacity="0.95" />
        </linearGradient>
      </defs>
      <rect width="400" height="150" fill={`url(#${id}-sky)`} />
      <circle cx={330 - seed * 37} cy="30" r="14" fill="#f9a8d4" opacity="0.65" />
      <path d="M0 150 L80 70 L140 110 L215 40 L300 115 L360 80 L400 105 L400 150 Z" fill={`url(#${id}-m1)`} />
      <path d="M0 150 L70 100 L165 135 L260 90 L340 140 L400 115 L400 150 Z" fill={`url(#${id}-m2)`} />
      <path d="M215 40 L232 60 L214 70 L202 55 Z" fill="#ffffff" opacity="0.35" />
    </svg>
  );
}

function planProgress(plan: Plan): number {
  const steps = plan.steps ?? [];
  if (steps.length > 0) {
    const done = steps.filter((s) => s.done).length;
    return Math.round((done / steps.length) * 100);
  }
  return plan.progress;
}

export function ProjectsPage() {
  const today = useMemo(() => new Date(), []);
  const plans = useLiveQuery(() => db.plans.toArray(), []) ?? [];
  const targets = useLiveQuery(() => db.targets.toArray(), []) ?? [];

  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [goalId, setGoalId] = useState('');
  const [image, setImage] = useState('');
  const [stepTexts, setStepTexts] = useState<Record<string, string>>({});

  const sorted = [...plans].sort((a, b) => {
    if (!a.dueDate && !b.dueDate) return a.createdAt.localeCompare(b.createdAt);
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;
    return a.dueDate.localeCompare(b.dueDate);
  });
  const deadlines = sorted.filter((p) => p.dueDate).sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''));

  const addPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = title.trim();
    if (!clean) return;
    const now = new Date().toISOString();
    const plan: Plan = {
      id: createId(),
      title: clean,
      progress: 0,
      dueDate: dueDate || undefined,
      goalId: goalId || undefined,
      image: image.trim() || undefined,
      steps: [],
      createdAt: now,
      updatedAt: now,
    };
    await db.plans.put(plan);
    setTitle('');
    setDueDate('');
    setGoalId('');
    setImage('');
  };

  const updatePlan = async (plan: Plan, patch: Partial<Plan>) => {
    const merged: Plan = { ...plan, ...patch, updatedAt: new Date().toISOString() };
    merged.progress = planProgress(merged);
    await db.plans.put(merged);
  };

  const addStep = async (plan: Plan, e: React.FormEvent) => {
    e.preventDefault();
    const text = (stepTexts[plan.id] ?? '').trim();
    if (!text) return;
    const step: ProjectStep = { id: createId(), title: text, done: false };
    await updatePlan(plan, { steps: [...(plan.steps ?? []), step] });
    setStepTexts({ ...stepTexts, [plan.id]: '' });
  };

  const toggleStep = async (plan: Plan, stepId: string) => {
    const steps = (plan.steps ?? []).map((s) => (s.id === stepId ? { ...s, done: !s.done } : s));
    await updatePlan(plan, { steps });
  };

  const removeStep = async (plan: Plan, stepId: string) => {
    await updatePlan(plan, { steps: (plan.steps ?? []).filter((s) => s.id !== stepId) });
  };

  const goalTitle = (id?: string) => (id ? targets.find((t) => t.id === id)?.title : undefined);

  return (
    <div className="animate-rise space-y-5 md:space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="label text-pink-300">Progetti</p>
          <h1 className="num mt-1 text-[28px] leading-none text-white md:text-[34px]">I tuoi progetti</h1>
          <p className="mt-1.5 text-sm text-muted">
            {plans.length === 0 ? 'Nessun progetto ancora.' : `${plans.length} ${plans.length === 1 ? 'progetto' : 'progetti'} · ${plans.filter((p) => planProgress(p) >= 100).length} completati`}
          </p>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_340px] lg:gap-6">
        <div className="space-y-5 md:space-y-6">
          <form onSubmit={addPlan} className="card grid grid-cols-1 items-end gap-3 p-4 md:grid-cols-[1.5fr_1fr_1fr_auto] md:p-5">
            <label className="flex flex-col gap-1.5 text-xs text-muted">
              Titolo
              <input
                className="field"
                placeholder="Nuovo progetto"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                aria-label="Titolo nuovo progetto"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs text-muted">
              Scadenza
              <input className="field" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} aria-label="Scadenza progetto" />
            </label>
            <label className="flex flex-col gap-1.5 text-xs text-muted">
              Obiettivo collegato
              <select className="field" value={goalId} onChange={(e) => setGoalId(e.target.value)} aria-label="Obiettivo collegato">
                <option value="">Nessuno</option>
                {targets.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="btn-primary">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Crea
            </button>
            <label className="flex flex-col gap-1.5 text-xs text-muted md:col-span-4">
              Immagine di copertina (URL, facoltativa)
              <input
                className="field"
                type="url"
                placeholder="https://… (se vuoto si usa la copertina montagna)"
                value={image}
                onChange={(e) => setImage(e.target.value)}
                aria-label="Immagine progetto"
              />
            </label>
          </form>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {sorted.length === 0 && (
              <div className="card px-5 py-12 text-center text-sm text-muted md:col-span-2">
                Nessun progetto. Creane uno qui sopra con nome e attività.
              </div>
            )}
            {sorted.map((plan, index) => {
              const color = BAR_COLORS[index % BAR_COLORS.length]!;
              const linked = goalTitle(plan.goalId);
              const progress = planProgress(plan);
              const steps = plan.steps ?? [];
              return (
                <article key={plan.id} className="card flex flex-col overflow-hidden">
                  <div className="relative h-32 w-full">
                    {plan.image ? (
                      <img src={plan.image} alt={`Copertina di ${plan.title}`} className="h-full w-full object-cover" />
                    ) : (
                      <CoverArt color={color} seed={index + 1} />
                    )}
                    <span className="absolute right-3 top-3 rounded-full bg-black/45 px-2.5 py-1 text-xs font-bold text-white backdrop-blur">
                      {progress}%
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-4 md:p-5">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-[17px] font-bold text-white">{plan.title}</h3>
                      <button
                        type="button"
                        onClick={() => void db.plans.delete(plan.id)}
                        aria-label={`Elimina progetto ${plan.title}`}
                        className="rounded-full p-2 text-muted transition-colors hover:bg-white/10 hover:text-rose-300"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      {plan.dueDate && (
                        <span className="chip">
                          <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                          {formatShortDate(plan.dueDate)} · {countdownLabel(plan.dueDate, today)}
                        </span>
                      )}
                      {linked && (
                        <span className="rounded-full bg-violet-400/15 px-3 py-1 text-xs font-medium text-violet-200">
                          Obiettivo: {linked}
                        </span>
                      )}
                    </div>

                    <div className="mt-4">
                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{
                            width: `${progress}%`,
                            background: `linear-gradient(90deg, ${color}aa, ${color})`,
                            boxShadow: `0 0 12px ${color}88`,
                          }}
                        />
                      </div>
                      {steps.length === 0 ? (
                        <>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={plan.progress}
                            aria-label={`Avanzamento di ${plan.title}`}
                            onChange={(e) => void updatePlan(plan, { progress: Number(e.target.value) })}
                            className="mt-2 w-full"
                          />
                          <p className="text-[11px] text-muted">Aggiungi attività per calcolare la percentuale dai passi fatti.</p>
                        </>
                      ) : (
                        <p className="mt-1.5 text-[11px] text-muted">
                          {steps.filter((s) => s.done).length} di {steps.length} attività fatte
                        </p>
                      )}
                    </div>

                    {/* ATTIVITÀ / STEP */}
                    <div className="mt-3 flex-1">
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
                        <ListTodo className="h-3.5 w-3.5" aria-hidden="true" />
                        Attività
                      </p>
                      <ul className="mt-2 space-y-1.5">
                        {steps.map((step) => (
                          <li key={step.id} className="group flex items-center gap-2 rounded-xl bg-white/[0.04] px-2.5 py-2">
                            <button
                              type="button"
                              onClick={() => void toggleStep(plan, step.id)}
                              aria-label={step.done ? `Riapri attività ${step.title}` : `Completa attività ${step.title}`}
                              aria-pressed={step.done}
                              className={cn(
                                'flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors',
                                step.done
                                  ? 'border-transparent bg-emerald-400 text-slate-950'
                                  : 'border-white/25 text-transparent hover:border-emerald-300',
                              )}
                            >
                              <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                            </button>
                            <span className={cn('min-w-0 flex-1 truncate text-sm', step.done ? 'text-muted line-through' : 'text-white')}>
                              {step.title}
                            </span>
                            <button
                              type="button"
                              onClick={() => void removeStep(plan, step.id)}
                              aria-label={`Elimina attività ${step.title}`}
                              className="p-1 text-muted/50 hover:text-rose-300"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </li>
                        ))}
                      </ul>
                      <form onSubmit={(e) => void addStep(plan, e)} className="mt-2 flex gap-2">
                        <input
                          className="field min-h-[38px] py-1.5 text-sm"
                          placeholder="Nuova attività…"
                          value={stepTexts[plan.id] ?? ''}
                          onChange={(e) => setStepTexts({ ...stepTexts, [plan.id]: e.target.value })}
                          aria-label={`Nuova attività per ${plan.title}`}
                        />
                        <button type="submit" className="btn-ghost min-h-[38px] shrink-0 px-3 py-1.5" aria-label={`Aggiungi attività a ${plan.title}`}>
                          <Plus className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </form>
                    </div>

                    <select
                      className="field mt-3"
                      value={plan.goalId ?? ''}
                      aria-label={`Obiettivo collegato a ${plan.title}`}
                      onChange={(e) => void updatePlan(plan, { goalId: e.target.value || undefined })}
                    >
                      <option value="">Nessun obiettivo collegato</option>
                      {targets.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        <aside className="card h-fit p-4 md:p-6">
          <h2 className="text-[15px] font-bold text-pink-300">Elenco scadenze</h2>
          <ul className="mt-3 space-y-2.5">
            {deadlines.length === 0 && <li className="py-3 text-center text-sm text-muted">Nessuna scadenza impostata.</li>}
            {deadlines.map((plan) => {
              const days = daysUntil(plan.dueDate, today);
              const overdue = days !== null && days < 0;
              return (
                <li key={plan.id} className="rounded-xl bg-white/[0.04] px-3.5 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium text-white">{plan.title}</span>
                    <span className={`text-xs ${overdue ? 'text-rose-300' : days !== null && days <= 3 ? 'text-amber-300' : 'text-muted'}`}>
                      {countdownLabel(plan.dueDate, today)}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-muted">
                    {formatShortDate(plan.dueDate)} · {planProgress(plan)}% fatto
                  </div>
                </li>
              );
            })}
          </ul>
        </aside>
      </div>
    </div>
  );
}

export default ProjectsPage;
