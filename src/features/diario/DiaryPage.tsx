import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { Lock, Save, Trash2 } from 'lucide-react';
import { db } from '../../db';
import type { DiaryEntry } from '../../db/nuovi-tipi';
import { createId } from '../../lib/id';
import { formatLongDate, formatShortDate, toISODate } from '../../lib/date';
import { MOOD_EMOJI, MOOD_LABELS, averageEnergy } from '../../lib/stats';
import { cn } from '../../lib/cn';

const MOODS: (1 | 2 | 3 | 4 | 5)[] = [1, 2, 3, 4, 5];

export function DiaryPage() {
  const todayIso = toISODate(new Date());
  const entries = useLiveQuery(() => db.diary.toArray(), []) ?? [];
  const [date, setDate] = useState(todayIso);
  const [text, setText] = useState('');
  const [mood, setMood] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [energy, setEnergy] = useState(60);
  const [saved, setSaved] = useState('');

  const existing = entries.find((e) => e.date === date);

  useEffect(() => {
    if (existing) {
      setText(existing.text);
      setMood(existing.mood);
      setEnergy(existing.energy);
    } else {
      setText('');
      setMood(3);
      setEnergy(60);
    }
  }, [date, existing?.id]);

  const sorted = [...entries].sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
  const avgEnergy = averageEnergy(entries);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();
    const entry: DiaryEntry = existing
      ? { ...existing, text, mood, energy, updatedAt: now }
      : { id: createId(), date, text, mood, energy, createdAt: now, updatedAt: now };
    await db.diary.put(entry);
    setSaved(`Voce del ${formatShortDate(date)} salvata.`);
    window.setTimeout(() => setSaved(''), 2500);
  };

  return (
    <div className="animate-rise">
      <header className="text-center">
        <p className="label text-pink-300">DIARIO</p>
        <h1 className="serif mt-1 text-[44px] leading-none text-white md:text-[64px]">Il tuo diario</h1>
        <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-muted md:text-sm">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          Privato: resta solo su questo PC, esportabile con il backup.
        </p>
      </header>

      <div className="mt-6 grid grid-cols-1 gap-5 md:mt-8 md:grid-cols-[1fr_420px] md:gap-6">
        <form onSubmit={save} className="glass p-5 md:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="serif text-xl text-white md:text-2xl">{formatLongDate(new Date(`${date}T12:00:00`))}</h2>
            <input
              className="field w-40 md:w-44"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              aria-label="Giorno della voce"
            />
          </div>

          <label className="mt-6 block">
            <span className="label">Umore</span>
            <div className="mt-3 flex flex-wrap items-center gap-2 md:gap-2.5">
              {MOODS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMood(m)}
                  aria-label={`Umore: ${MOOD_LABELS[m]}`}
                  aria-pressed={mood === m}
                  className={cn(
                    'flex h-12 w-12 items-center justify-center rounded-2xl border text-2xl transition-all md:h-14 md:w-14',
                    mood === m
                      ? 'scale-110 border-pink-300/70 bg-pink-400/15 shadow-glow'
                      : 'border-white/10 bg-white/[0.04] opacity-60 hover:opacity-100',
                  )}
                >
                  {MOOD_EMOJI[m]}
                </button>
              ))}
              <span className="w-full text-sm text-muted md:ml-2 md:w-auto md:self-center">{MOOD_LABELS[mood]}</span>
            </div>
          </label>

          <label className="mt-6 block">
            <span className="label">Energia · {energy}%</span>
            <input
              type="range"
              min={0}
              max={100}
              value={energy}
              onChange={(e) => setEnergy(Number(e.target.value))}
              className="mt-3 w-full"
            />
          </label>

          <label className="mt-6 block">
            <span className="label">Scrivi la giornata</span>
            <textarea
              className="field mt-3 min-h-[220px] resize-y leading-relaxed"
              placeholder="Cosa è successo oggi? Cosa vuoi ricordare?"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </label>

          <div className="mt-5 flex items-center gap-4">
            <button type="submit" className="btn-primary flex-1 md:flex-none">
              <Save className="h-4 w-4" aria-hidden="true" />
              {existing ? 'Aggiorna voce' : 'Salva voce'}
            </button>
            {saved && <span className="text-sm text-cyan-300">{saved}</span>}
          </div>
        </form>

        <aside className="glass h-fit p-5 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-pink-300">Ultimi giorni</h2>
            {avgEnergy !== null && <span className="chip">Energia media {Math.round(avgEnergy)}%</span>}
          </div>
          <ul className="mt-4 space-y-2.5">
            {sorted.length === 0 && (
              <li className="py-8 text-center text-sm text-muted">Nessuna voce ancora. Inizia da oggi.</li>
            )}
            {sorted.map((entry) => (
              <li key={entry.id}>
                <button
                  type="button"
                  onClick={() => setDate(entry.date)}
                  className={cn(
                    'group w-full rounded-2xl border px-4 py-3 text-left transition-colors',
                    entry.date === date
                      ? 'border-pink-300/40 bg-pink-400/10'
                      : 'border-white/[0.07] bg-white/[0.03] hover:border-white/20',
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-white">{formatShortDate(entry.date)}</span>
                    <span className="text-lg">{MOOD_EMOJI[entry.mood]}</span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-muted">{entry.text || 'Nessun testo'}</p>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-[11px] text-muted">Energia {entry.energy}%</span>
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        void db.diary.delete(entry.id);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.stopPropagation();
                          void db.diary.delete(entry.id);
                        }
                      }}
                      aria-label={`Elimina voce del ${entry.date}`}
                      className="text-muted/40 opacity-0 transition-colors hover:text-rose-300 group-hover:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}

export default DiaryPage;
