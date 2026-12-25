import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Plus, Trash2, Upload } from 'lucide-react';
import { db } from '../../db';
import type { TrainingSession, WorkoutKind } from '../../db/nuovi-tipi';
import { createId } from '../../lib/id';
import { formatShortDate, toISODate } from '../../lib/date';
import { workoutStreak } from '../../lib/stats';
import { AnimatedNumber, ProgressRing } from '../../components/ui/ProgressRing';
import { cn } from '../../lib/cn';

const KINDS: WorkoutKind[] = ['Palestra', 'Corsa', 'Calisthenics', 'Casa', 'Bici', 'Altro'];

function monthMatrix(year: number, month: number): (string | null)[] {
  const first = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const offset = (first.getDay() + 6) % 7; // lunedì = 0
  const cells: (string | null)[] = Array.from({ length: offset }, () => null);
  for (let d = 1; d <= daysInMonth; d += 1) {
    cells.push(toISODate(new Date(year, month, d)));
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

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

export function FitnessPage() {
  const today = useMemo(() => new Date(), []);
  const todayIso = toISODate(today);
  const sessions = useLiveQuery(() => db.sessions.toArray(), []) ?? [];
  const [cursor, setCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [showForm, setShowForm] = useState(false);
  const [kind, setKind] = useState<WorkoutKind>('Palestra');
  const [duration, setDuration] = useState('60');
  const [date, setDate] = useState(todayIso);
  const [message, setMessage] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const trainedDates = new Set(sessions.map((s) => s.date));
  const streak = workoutStreak(sessions, today);
  const trainedToday = trainedDates.has(todayIso);
  const cells = monthMatrix(cursor.getFullYear(), cursor.getMonth());

  // Costanza: giorni allenati nel mese corrente fino a oggi.
  const monthPrefix = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  const monthDaysTrained = new Set(sessions.filter((s) => s.date.startsWith(monthPrefix)).map((s) => s.date)).size;
  const monthDaysSoFar = today.getDate();
  const consistency = monthDaysSoFar > 0 ? Math.min(100, Math.round((monthDaysTrained / monthDaysSoFar) * 100)) : 0;

  // Barre: ultimi 10 giorni (minuti di allenamento).
  const last10 = Array.from({ length: 10 }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (9 - i));
    const iso = toISODate(d);
    const min = sessions.filter((s) => s.date === iso).reduce((sum, s) => sum + s.durationMin, 0);
    return { iso, min };
  });
  const maxMin = Math.max(60, ...last10.map((d) => d.min));

  const recent = [...sessions].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)).slice(0, 6);

  const addSession = async (e: React.FormEvent) => {
    e.preventDefault();
    const durationMin = Number(duration);
    if (!Number.isFinite(durationMin) || durationMin <= 0 || !date) return;
    await db.sessions.put({
      id: createId(),
      date,
      kind,
      durationMin: Math.round(durationMin),
      createdAt: new Date().toISOString(),
    });
    setShowForm(false);
    setMessage('');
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
    <div className="animate-rise">
      <header className="text-center">
        <p className="label text-cyan-300">FITNESS</p>
        <h1 className="serif mt-1 text-[64px] leading-none text-white md:text-[96px]">
          <AnimatedNumber value={streak} />
        </h1>
        <p className="mt-1 text-[17px] text-white/80">{streak === 1 ? 'giorno di fila' : 'giorni di fila'}</p>
      </header>

      <div className="mt-6 grid grid-cols-1 gap-5 md:mt-8 md:grid-cols-3 md:gap-6">
        {/* CALENDARIO MENSILE */}
        <section className="glass flex flex-col p-5 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-cyan-300">Questa settimana</h2>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
                aria-label="Mese precedente"
                className="rounded-full p-1.5 text-muted hover:bg-white/10 hover:text-white"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="w-28 text-center text-xs font-medium capitalize text-white">
                {new Intl.DateTimeFormat('it-IT', { month: 'long', year: 'numeric' }).format(cursor)}
              </span>
              <button
                type="button"
                onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
                aria-label="Mese successivo"
                className="rounded-full p-1.5 text-muted hover:bg-white/10 hover:text-white"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-7 gap-1.5 text-center text-[10px] font-semibold uppercase tracking-wider text-muted">
            {['L', 'M', 'M', 'G', 'V', 'S', 'D'].map((d, i) => (
              <span key={i}>{d}</span>
            ))}
          </div>
          <div className="mt-2 grid grid-cols-7 gap-1.5">
            {cells.map((iso, i) => {
              if (!iso) return <span key={`empty-${i}`} />;
              const trained = trainedDates.has(iso);
              const isToday = iso === todayIso;
              return (
                <span
                  key={iso}
                  title={trained ? `Allenato il ${formatShortDate(iso)}` : formatShortDate(iso)}
                  className={cn(
                    'flex aspect-square items-center justify-center rounded-xl text-xs font-medium transition-all',
                    trained
                      ? 'bg-gradient-to-br from-cyan-400/90 to-violet-500/90 text-white shadow-glow-cyan'
                      : 'bg-white/[0.04] text-muted',
                    isToday && !trained && 'ring-1 ring-cyan-300/60 text-white',
                    isToday && trained && 'ring-2 ring-white/70',
                  )}
                >
                  {Number(iso.slice(8, 10))}
                </span>
              );
            })}
          </div>
          <p className="mt-4 text-xs text-muted">
            {monthDaysTrained} giorni allenati questo mese
          </p>
        </section>

        {/* COSTANZA */}
        <section className="glass flex flex-col items-center p-5 md:p-6">
          <ProgressRing percent={consistency} size={190} stroke={14} from="#22d3ee" to="#a855f7" label="Costanza del mese">
            <span className="serif text-4xl text-white">{consistency}%</span>
            <span className="label mt-1">Costanza</span>
          </ProgressRing>
          <div className="mt-8 flex h-28 w-full items-end justify-center gap-2.5">
            {last10.map((d) => (
              <div key={d.iso} className="flex h-full w-5 flex-col justify-end" title={`${d.iso}: ${d.min} min`}>
                <div
                  className="rounded-t-md bg-gradient-to-t from-violet-600 to-fuchsia-400 transition-all duration-700"
                  style={{ height: `${Math.max(4, (d.min / maxMin) * 100)}%`, opacity: d.min > 0 ? 1 : 0.25 }}
                />
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-muted">Minuti di allenamento · ultimi 10 giorni</p>
        </section>

        {/* ULTIMI ALLENAMENTI */}
        <section className="glass flex flex-col p-5 md:p-6">
          <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-violet-300">Ultimi allenamenti</h2>
          <ul className="mt-4 flex-1 space-y-2">
            {recent.length === 0 && (
              <li className="py-8 text-center text-sm text-muted">Nessun allenamento registrato.</li>
            )}
            {recent.map((s) => (
              <li key={s.id} className="group flex items-center justify-between rounded-2xl bg-white/[0.04] px-4 py-3">
                <span className="text-[15px] text-white">
                  {s.kind} <span className="text-muted">·</span> {s.durationMin} min{' '}
                  <span className="text-muted">·</span> <span className="text-muted">{formatShortDate(s.date)}</span>
                </span>
                <button
                  type="button"
                  onClick={() => db.sessions.delete(s.id)}
                  aria-label={`Elimina allenamento ${s.kind} del ${s.date}`}
                  className="p-2 text-muted/40 transition-colors hover:text-rose-300 md:opacity-0 md:group-hover:opacity-100"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex justify-center">
            <button
              type="button"
              className="btn-primary w-full md:w-auto"
              onClick={() => {
                setShowForm((v) => !v);
                setDate(todayIso);
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {trainedToday ? 'Altro allenamento oggi' : 'Allenato oggi'}
            </button>
          </div>

          {showForm && (
            <form onSubmit={addSession} className="mt-4 animate-rise space-y-2.5 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
              <div className="grid grid-cols-2 gap-2.5">
                <label className="flex flex-col gap-1 text-[11px] text-muted">
                  Tipo
                  <select className="field" value={kind} onChange={(e) => setKind(e.target.value as WorkoutKind)}>
                    {KINDS.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-[11px] text-muted">
                  Durata (min)
                  <input
                    className="field"
                    type="number"
                    min={1}
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                  />
                </label>
              </div>
              <label className="flex flex-col gap-1 text-[11px] text-muted">
                Data
                <input className="field" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </label>
              <div className="flex gap-2">
                <button type="submit" className="btn-primary flex-1">
                  Salva
                </button>
                <button type="button" className="btn-ghost" onClick={() => setShowForm(false)}>
                  Annulla
                </button>
              </div>
            </form>
          )}
        </section>
      </div>

      <section className="glass mt-5 flex flex-col items-start justify-between gap-4 p-5 md:mt-6 md:flex-row md:items-center">
        <div>
          <h2 className="text-sm font-semibold text-white">Import / Export CSV</h2>
          <p className="mt-1 text-xs text-muted">
            Formato: <code className="text-cyan-300">data;tipo;durata_min</code> (es. 2027-01-05;Palestra;60). Utile per portare dati da Symmetry o altro.
          </p>
          {message && <p className="mt-2 text-xs text-cyan-300">{message}</p>}
        </div>
        <div className="flex w-full shrink-0 gap-2 md:w-auto">
          <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={importCsv} />
          <button type="button" className="btn-ghost flex-1 md:flex-none" onClick={() => fileRef.current?.click()}>
            <Upload className="h-4 w-4" aria-hidden="true" />
            Importa CSV
          </button>
          <button type="button" className="btn-ghost flex-1 md:flex-none" onClick={exportCsv} disabled={sessions.length === 0}>
            <Download className="h-4 w-4" aria-hidden="true" />
            Esporta CSV
          </button>
        </div>
      </section>
    </div>
  );
}

export default FitnessPage;
