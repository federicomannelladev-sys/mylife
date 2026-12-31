import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import {
  BookOpen,
  Check,
  ExternalLink,
  GraduationCap,
  Pencil,
  PlayCircle,
  Plus,
  Trash2,
  X,
  type LucideIcon,
} from 'lucide-react';
import { db } from '../../db';
import type { LearningItem } from '../../db/types';
import { createId } from '../../lib/id';
import { IconBadge } from '../../components/ui/IconBadge';
import { ProgressRing } from '../../components/ui/ProgressRing';
import { cn } from '../../lib/cn';

const KINDS: { value: LearningItem['kind']; label: string; icon: LucideIcon; color: string }[] = [
  { value: 'book', label: 'Libro', icon: BookOpen, color: '#fb923c' },
  { value: 'course', label: 'Corso', icon: GraduationCap, color: '#a78bfa' },
  { value: 'video', label: 'Video', icon: PlayCircle, color: '#38bdf8' },
  { value: 'article', label: 'Articolo', icon: BookOpen, color: '#34d399' },
  { value: 'other', label: 'Altro', icon: BookOpen, color: '#f472b6' },
];

function kindInfo(kind: LearningItem['kind']) {
  return KINDS.find((k) => k.value === kind) ?? KINDS[0]!;
}

function statusFor(progress: number): LearningItem['status'] {
  if (progress >= 100) return 'completed';
  if (progress > 0) return 'inProgress';
  return 'planned';
}

function statusLabel(item: LearningItem): string {
  if (item.progress >= 100) return 'Completato';
  if (item.progress > 0) return 'In corso';
  return 'Da iniziare';
}

interface Draft {
  id?: string;
  title: string;
  kind: LearningItem['kind'];
  progress: number;
  url: string;
  notes: string;
}

function emptyDraft(): Draft {
  return { title: '', kind: 'course', progress: 0, url: '', notes: '' };
}

export function LearningPage() {
  const items = useLiveQuery(() => db.learning.toArray(), []) ?? [];
  const [draft, setDraft] = useState<Draft | null>(null);

  const sorted = [...items].sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''));
  const completed = items.filter((i) => i.progress >= 100).length;
  const averageProgress =
    items.length === 0 ? 0 : Math.round(items.reduce((sum, i) => sum + (Number.isFinite(i.progress) ? i.progress : 0), 0) / items.length);

  const saveDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const title = draft.title.trim();
    if (!title) return;
    const nowIso = new Date().toISOString();
    const existing = draft.id ? await db.learning.get(draft.id) : undefined;
    const progress = Math.max(0, Math.min(100, Math.round(draft.progress)));
    const item: LearningItem = {
      id: existing?.id ?? createId(),
      title,
      kind: draft.kind,
      status: statusFor(progress),
      progress,
      url: draft.url.trim() || undefined,
      notes: draft.notes.trim() || undefined,
      startedAt: existing?.startedAt ?? (progress > 0 ? nowIso : undefined),
      completedAt: progress >= 100 ? existing?.completedAt ?? nowIso : undefined,
      createdAt: existing?.createdAt ?? nowIso,
      updatedAt: nowIso,
    };
    await db.learning.put(item);
    setDraft(null);
  };

  const setProgress = async (item: LearningItem, progress: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(progress)));
    const nowIso = new Date().toISOString();
    await db.learning.put({
      ...item,
      progress: clamped,
      status: statusFor(clamped),
      startedAt: item.startedAt ?? (clamped > 0 ? nowIso : undefined),
      completedAt: clamped >= 100 ? item.completedAt ?? nowIso : undefined,
      updatedAt: nowIso,
    });
  };

  return (
    <div className="animate-rise space-y-5 md:space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="label text-orange-300">Apprendimento</p>
          <h1 className="num mt-1 text-[28px] leading-none text-white md:text-[34px]">Corsi e libri</h1>
          <p className="mt-1.5 text-sm text-muted">
            {items.length === 0 ? 'Ancora nessun corso.' : `${completed} su ${items.length} completati · progresso medio ${averageProgress}%`}
          </p>
        </div>
        <button type="button" onClick={() => setDraft(emptyDraft())} className="btn-primary">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Nuovo corso
        </button>
      </header>

      {items.length > 0 && (
        <section className="card flex items-center gap-5 p-5" aria-label="Riepilogo apprendimento">
          <div className="w-[128px] shrink-0">
            <ProgressRing percent={averageProgress} size={128} stroke={12} from="#fb923c" to="#a78bfa" label="Progresso medio dei corsi">
              <span className="num text-[28px] leading-none text-white">{averageProgress}%</span>
            </ProgressRing>
          </div>
          <div>
            <p className="label">Progresso medio</p>
            <p className="num mt-1 text-[22px] text-white">
              {completed}/{items.length}
            </p>
            <p className="mt-1 text-xs text-muted">corsi o libri completati</p>
          </div>
        </section>
      )}

      {sorted.length === 0 ? (
        <div className="card px-5 py-12 text-center text-sm text-muted">
          Nessun corso o libro ancora. Tocca «Nuovo corso» e aggiungi il primo con la sua percentuale.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {sorted.map((item) => {
            const info = kindInfo(item.kind);
            return (
              <article key={item.id} className="card flex flex-col p-4 md:p-5">
                <div className="flex items-start gap-3">
                  <IconBadge icon={info.icon} color={info.color} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold text-white">{item.title}</p>
                    <p className="mt-0.5 text-[12px] text-muted">
                      {info.label} · {statusLabel(item)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          id: item.id,
                          title: item.title,
                          kind: item.kind,
                          progress: item.progress,
                          url: item.url ?? '',
                          notes: item.notes ?? '',
                        })
                      }
                      aria-label={`Modifica corso ${item.title}`}
                      className="rounded-full p-2 text-muted transition-colors hover:bg-white/10 hover:text-white"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void db.learning.delete(item.id)}
                      aria-label={`Elimina corso ${item.title}`}
                      className="rounded-full p-2 text-muted transition-colors hover:bg-white/10 hover:text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <span className="label">Avanzamento</span>
                  <span className="num text-[22px] text-white">{item.progress}%</span>
                </div>
                <div className="progress-track mt-2">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${item.progress}%`,
                      background: item.progress >= 100 ? '#34d399' : `linear-gradient(90deg, ${info.color}aa, ${info.color})`,
                      boxShadow: `0 0 12px ${info.color}88`,
                    }}
                  />
                </div>
                <label className="mt-3">
                  <span className="sr-only">Avanzamento di {item.title}</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={item.progress}
                    onChange={(e) => void setProgress(item, Number(e.target.value))}
                    className="w-full"
                  />
                </label>
                {item.notes && <p className="mt-1 text-xs text-muted">{item.notes}</p>}
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void setProgress(item, item.progress + 10)}
                    disabled={item.progress >= 100}
                    className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/10 disabled:opacity-40"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    +10%
                  </button>
                  {item.url && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] px-3 py-1.5 text-xs font-semibold brand-text hover:bg-white/10"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      Apri Link
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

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
            aria-label={draft.id ? 'Modifica corso' : 'Nuovo corso'}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-lg font-bold text-white">{draft.id ? 'Modifica corso' : 'Nuovo corso'}</h2>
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
              <label className="flex flex-col gap-1.5 text-xs text-muted">
                Titolo
                <input
                  className="field"
                  placeholder="Es. Corso di inglese B2"
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  autoFocus
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5 text-xs text-muted">
                  Tipo
                  <select
                    className="field"
                    value={draft.kind}
                    onChange={(e) => setDraft({ ...draft, kind: e.target.value as LearningItem['kind'] })}
                  >
                    {KINDS.map((k) => (
                      <option key={k.value} value={k.value}>
                        {k.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1.5 text-xs text-muted">
                  Completato (%)
                  <input
                    className="field"
                    type="number"
                    min={0}
                    max={100}
                    value={draft.progress}
                    onChange={(e) => setDraft({ ...draft, progress: Number(e.target.value) })}
                  />
                </label>
              </div>
              <label className="flex flex-col gap-1.5 text-xs text-muted">
                Link (facoltativo)
                <input
                  className="field"
                  type="url"
                  placeholder="https://…"
                  value={draft.url}
                  onChange={(e) => setDraft({ ...draft, url: e.target.value })}
                />
              </label>
              <label className="flex flex-col gap-1.5 text-xs text-muted">
                Note (facoltative)
                <input
                  className="field"
                  placeholder="Es. ripasso ogni domenica"
                  value={draft.notes}
                  onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                />
              </label>
              <div className={cn('flex gap-2 pt-2')}>
                <button type="submit" className="btn-primary flex-1">
                  Salva corso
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

export default LearningPage;
