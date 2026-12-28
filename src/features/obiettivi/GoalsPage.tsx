import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { db } from '../../db';
import type { Target } from '../../db/nuovi-tipi';
import { ACCENT_COLORS } from '../../db/nuovi-tipi';
import { createId } from '../../lib/id';
import { colorForIndex, completedTargetsPercent } from '../../lib/stats';
import { AnimatedNumber, ProgressRing } from '../../components/ui/ProgressRing';
import { Goals2027 } from './Goals2027';

export function GoalsPage() {
  const targets = useLiveQuery(() => db.targets.toArray(), []) ?? [];
  const [title, setTitle] = useState('');

  const sorted = [...targets].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const completedPercent = completedTargetsPercent(targets);
  const completedCount = targets.filter((t) => t.progress >= 100).length;

  const addTarget = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = title.trim();
    if (!clean) return;
    const now = new Date().toISOString();
    const target: Target = {
      id: createId(),
      title: clean,
      progress: 0,
      color: colorForIndex(targets.length, ACCENT_COLORS),
      createdAt: now,
      updatedAt: now,
    };
    await db.targets.put(target);
    setTitle('');
  };

  const setProgress = async (target: Target, progress: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(progress)));
    await db.targets.put({ ...target, progress: clamped, updatedAt: new Date().toISOString() });
  };

  return (
    <div className="animate-rise">
      <header className="text-center">
        <p className="label text-pink-300">OBIETTIVI</p>
        <h1 className="serif mt-1 text-[64px] leading-none text-white md:text-[96px]">
          <AnimatedNumber value={completedPercent} />%
        </h1>
        <p className="mt-1 text-[17px] text-white/80">
          obiettivi completati · {completedCount} su {targets.length}
        </p>
      </header>

      <div className="mt-6 grid grid-cols-1 gap-5 md:mt-8 md:grid-cols-[1fr_360px] md:gap-6">
        <section className="glass p-5 md:p-6">
          <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-pink-300">I tuoi obiettivi</h2>
          <form onSubmit={addTarget} className="mt-4 flex flex-wrap gap-2.5 md:flex-nowrap md:gap-3">
            <input
              className="field w-full md:w-auto md:flex-1"
              placeholder="Nuovo obiettivo (es. Leggere 12 libri)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              aria-label="Titolo nuovo obiettivo"
            />
            <button type="submit" className="btn-primary shrink-0">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Aggiungi
            </button>
          </form>

          <ul className="mt-5 space-y-4">
            {sorted.length === 0 && (
              <li className="rounded-2xl border border-dashed border-white/10 px-5 py-10 text-center text-sm text-muted">
                Nessun obiettivo. Aggiungi il primo qui sopra.
              </li>
            )}
            {sorted.map((target) => (
              <li key={target.id} className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-5">
                <div className="flex items-center gap-3">
                  <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: target.color }} />
                  <span className="flex-1 text-lg font-medium text-white">{target.title}</span>
                  <span className="serif text-2xl text-white">{target.progress}%</span>
                  <button
                    type="button"
                    onClick={() => db.targets.delete(target.id)}
                    aria-label={`Elimina obiettivo ${target.title}`}
                    className="p-2 text-muted/50 transition-colors hover:text-rose-300"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="progress-track mt-4">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${target.progress}%`,
                      background: `linear-gradient(90deg, ${target.color}aa, ${target.color})`,
                      boxShadow: `0 0 14px ${target.color}88`,
                    }}
                  />
                </div>
                <div className="mt-3 flex items-center gap-3">
                  <label className="sr-only" htmlFor={`slider-${target.id}`}>
                    Avanzamento di {target.title}
                  </label>
                  <input
                    id={`slider-${target.id}`}
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={target.progress}
                    onChange={(e) => setProgress(target, Number(e.target.value))}
                    className="flex-1"
                  />
                  {target.progress >= 100 && (
                    <span className="rounded-full bg-emerald-400/15 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                      Completato
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="glass flex flex-col items-center p-5 md:p-6">
          <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-pink-300">Completati</h2>
          <div className="mt-6">
            <ProgressRing percent={completedPercent} size={210} stroke={16} from="#f472b6" to="#a855f7" label="Obiettivi completati">
              <span className="serif text-5xl text-white">{completedPercent}%</span>
              <span className="label mt-1">completati</span>
            </ProgressRing>
          </div>
          <ul className="mt-8 w-full space-y-2.5">
            {sorted.map((target) => (
              <li key={target.id} className="flex items-center gap-2 text-sm text-white/85">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: target.color }} />
                <span className="flex-1 truncate">{target.title}</span>
                <span className="text-muted">{target.progress}%</span>
              </li>
            ))}
            {sorted.length === 0 && <li className="text-center text-sm text-muted">Nessun dato ancora.</li>}
          </ul>
          <p className="mt-6 text-center text-[11px] leading-relaxed text-muted">
            L'avanzamento si imposta a mano con il cursore, da 0 a 100.
          </p>
        </section>
      </div>

      <Goals2027 />
    </div>
  );
}

export default GoalsPage;
