import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { db } from '../../db';
import type { DayTask } from '../../db/nuovi-tipi';
import { createId } from '../../lib/id';
import { parseQuickAdd, quickAddMessage } from '../../lib/quickAdd';

/** Riquadro della Home: scrivi una frase, MyLIFE ricava giorno e ora e crea il task. */
export function QuickAdd() {
  const [text, setText] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = text.trim();
    if (!clean) return;
    const now = new Date();
    const result = parseQuickAdd(clean, now);
    const task: DayTask = {
      id: createId(),
      date: result.date,
      title: result.title,
      time: result.time,
      done: false,
      createdAt: now.toISOString(),
    };
    await db.tasks.put(task);
    setMessage(quickAddMessage(result, now));
    setText('');
  };

  return (
    <section
      className="glass mt-6 w-full max-w-[520px] animate-fade-in p-4 md:mt-8 md:p-5"
      style={{ animationDelay: '420ms' }}
      aria-label="Aggiunta rapida dalle frasi"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[10px] font-semibold uppercase tracking-[0.28em] text-muted">Aggiungi in fretta</h2>
        <Sparkles className="h-4 w-4 text-cyan-300/80" aria-hidden="true" />
      </div>

      <form onSubmit={add} className="mt-3 flex flex-col gap-2.5 md:flex-row md:items-center md:gap-3">
        <label className="sr-only" htmlFor="quick-add-input">
          Scrivi un'attività con giorno e ora
        </label>
        <input
          id="quick-add-input"
          className="field w-full md:flex-1"
          placeholder="Es. «cena alle 20», «palestra lunedì alle 18»"
          value={text}
          onChange={(e) => setText(e.target.value)}
          autoComplete="off"
        />
        <button type="submit" className="btn-primary shrink-0">
          Aggiungi
        </button>
      </form>

      <p className="mt-2 text-[11px] leading-relaxed text-muted">
        Scrivi come parli: capisco oggi, domani, i giorni della settimana, «stasera» e l'ora.
      </p>

      {message && (
        <p role="status" className="mt-2 text-xs font-medium text-cyan-300">
          {message}
        </p>
      )}
    </section>
  );
}

export default QuickAdd;
