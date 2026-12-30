import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import { CalendarDays, Plus, Trash2 } from 'lucide-react';
import { db } from '../../db';
import type { Plan } from '../../db/nuovi-tipi';
import { createId } from '../../lib/id';
import { formatShortDate } from '../../lib/date';
import { countdownLabel, daysUntil } from '../../lib/stats';

const BAR_COLORS = ['#a78bfa', '#22d3ee', '#f472b6', '#34d399'];

export function ProjectsPage() {
  const today = useMemo(() => new Date(), []);
  const plans = useLiveQuery(() => db.plans.toArray(), []) ?? [];
  const targets = useLiveQuery(() => db.targets.toArray(), []) ?? [];

  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [goalId, setGoalId] = useState('');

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
      createdAt: now,
      updatedAt: now,
    };
    await db.plans.put(plan);
    setTitle('');
    setDueDate('');
    setGoalId('');
  };

  const updatePlan = async (plan: Plan, patch: Partial<Plan>) => {
    await db.plans.put({ ...plan, ...patch, updatedAt: new Date().toISOString() });
  };

  const goalTitle = (id?: string) => (id ? targets.find((t) => t.id === id)?.title : undefined);

  return (
    <div className="animate-rise">
      <header className="text-center">
        <p className="label text-emerald-300">PROGETTI</p>
        <h1 className="serif mt-1 text-[52px] leading-none text-white md:text-[72px]">{plans.length}</h1>
        <p className="mt-1 text-[17px] text-white/80">{plans.length === 1 ? 'progetto attivo' : 'progetti attivi'}</p>
      </header>

      <div className="mt-6 grid grid-cols-1 gap-5 md:mt-8 md:grid-cols-[1fr_360px] md:gap-6">
        <section className="space-y-5 md:space-y-6">
          <form onSubmit={addPlan} className="glass grid grid-cols-1 items-end gap-3 p-5 md:grid-cols-[1.6fr_1fr_1fr_auto]">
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
            <button type="submit" className="btn-primary md:w-auto">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Crea
            </button>
          </form>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {sorted.length === 0 && (
              <div className="glass px-5 py-12 text-center text-sm text-muted md:col-span-2">
                Nessun progetto. Creane uno qui sopra.
              </div>
            )}
            {sorted.map((plan, index) => {
              const color = BAR_COLORS[index % BAR_COLORS.length]!;
              const linked = goalTitle(plan.goalId);
              return (
                <article key={plan.id} className="glass flex flex-col p-5 md:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-lg font-semibold text-white">{plan.title}</h3>
                    <button
                      type="button"
                      onClick={() => db.plans.delete(plan.id)}
                      aria-label={`Elimina progetto ${plan.title}`}
                      className="p-2 text-muted/50 transition-colors hover:text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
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

                  <div className="mt-5 flex items-center justify-between">
                    <span className="label">Avanzamento</span>
                    <span className="serif text-2xl text-white">{plan.progress}%</span>
                  </div>
                  <div className="progress-track mt-2">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${plan.progress}%`,
                        background: `linear-gradient(90deg, ${color}aa, ${color})`,
                        boxShadow: `0 0 14px ${color}88`,
                      }}
                    />
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={plan.progress}
                    aria-label={`Avanzamento di ${plan.title}`}
                    onChange={(e) => updatePlan(plan, { progress: Number(e.target.value) })}
                    className="mt-3 w-full"
                  />

                  <select
                    className="field mt-3"
                    value={plan.goalId ?? ''}
                    aria-label={`Obiettivo collegato a ${plan.title}`}
                    onChange={(e) => updatePlan(plan, { goalId: e.target.value || undefined })}
                  >
                    <option value="">Nessun obiettivo collegato</option>
                    {targets.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                </article>
              );
            })}
          </div>
        </section>

        <aside className="glass h-fit p-5 md:p-6">
          <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-300">Elenco scadenze</h2>
          <ul className="mt-4 space-y-2.5">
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
                    {formatShortDate(plan.dueDate)} · {plan.progress}% fatto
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
