import { useCallback, useRef, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import {
  downloadJson,
  exportDatabase,
  importDatabase,
  serializeBackup,
  summarizeBackup,
  validateBackup,
  type BackupFile,
  type BackupSummary,
} from '../../lib/backup';

export function SettingsPage() {
  const [isImporting, setIsImporting] = useState(false);
  const [status, setStatus] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
  const [pending, setPending] = useState<{ backup: BackupFile; summary: BackupSummary } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleExport = async () => {
    const backup = await exportDatabase();
    downloadJson(`mylife-backup-${backup.exportedAt.slice(0, 10)}.json`, serializeBackup(backup));
    setStatus({ tone: 'ok', text: 'Backup esportato nel file JSON.' });
  };

  const handleFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const raw = e.target?.result;
      if (typeof raw !== 'string') return;
      try {
        const backup = validateBackup(JSON.parse(raw));
        setPending({ backup, summary: summarizeBackup(backup) });
        setStatus(null);
      } catch (err) {
        setPending(null);
        setStatus({ tone: 'error', text: err instanceof Error ? err.message : 'File non valido.' });
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const confirmImport = useCallback(async () => {
    if (!pending) return;
    const ok = window.confirm(
      'Vuoi sostituire tutti i dati attuali con quelli del file di backup? I dati attuali verranno sovrascritti.',
    );
    if (!ok) return;
    setIsImporting(true);
    setStatus(null);
    try {
      await importDatabase(pending.backup);
      setStatus({ tone: 'ok', text: 'Dati ripristinati correttamente dal backup.' });
      setPending(null);
    } catch {
      setStatus({ tone: 'error', text: 'Ripristino non riuscito: i dati precedenti non sono stati toccati.' });
    }
    setIsImporting(false);
  }, [pending]);

  return (
    <div className="animate-rise mx-auto max-w-4xl">
      <header className="text-center">
        <p className="label text-cyan-300">BACKUP</p>
        <h1 className="serif mt-1 text-[44px] leading-none text-white md:text-[64px]">I tuoi dati</h1>
        <p className="mt-2 text-sm text-muted">
          Tutto resta in locale (IndexedDB) su questo PC. Esporta un file JSON per metterlo al sicuro o spostarlo.
        </p>
      </header>

      <div className="mt-6 grid grid-cols-1 gap-5 md:mt-8 md:grid-cols-2 md:gap-6">
        <section className="glass p-5 md:p-6">
          <h2 className="text-lg font-semibold text-white">Esporta backup</h2>
          <p className="mt-2 text-sm text-muted">
            Scarica un file JSON con scuola, fitness, obiettivi, progetti, diario, task e impostazioni.
          </p>
          <button type="button" onClick={handleExport} className="btn-primary mt-5">
            <Download className="h-4 w-4" aria-hidden="true" />
            Esporta backup
          </button>
        </section>

        <section className="glass p-5 md:p-6">
          <h2 className="text-lg font-semibold text-white">Importa backup</h2>
          <p className="mt-2 text-sm text-muted">
            Ripristina i dati da un file JSON esportato da MYLIFE. L'operazione sostituisce i dati attuali.
          </p>
          <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={handleFile} />
          <button type="button" onClick={() => fileRef.current?.click()} className="btn-ghost mt-5">
            <Upload className="h-4 w-4" aria-hidden="true" />
            Scegli file…
          </button>

          {pending && (
            <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-sm">
              <p className="font-medium text-white">Contenuto del backup</p>
              <p className="mt-2 text-xs leading-relaxed text-muted">
                {pending.summary.subjects} materie, {pending.summary.grades} voti, {pending.summary.exams} verifiche,{' '}
                {pending.summary.sessions} allenamenti, {pending.summary.targets} obiettivi, {pending.summary.plans} progetti,{' '}
                {pending.summary.diary} voci di diario, {pending.summary.tasks} task. Totale {pending.summary.totalRecords} record.
              </p>
              <div className="mt-4 flex gap-2">
                <button type="button" onClick={confirmImport} disabled={isImporting} className="btn-primary flex-1 disabled:opacity-50">
                  {isImporting ? 'Importazione…' : 'Ripristina questi dati'}
                </button>
                <button type="button" onClick={() => setPending(null)} className="btn-ghost">
                  Annulla
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {status && (
        <p
          role="status"
          className={`mt-6 rounded-2xl px-5 py-3 text-sm ${
            status.tone === 'ok'
              ? 'border border-emerald-400/20 bg-emerald-400/10 text-emerald-200'
              : 'border border-rose-400/20 bg-rose-400/10 text-rose-200'
          }`}
        >
          {status.text}
        </p>
      )}

      <section className="glass mt-5 p-5 text-sm leading-relaxed text-muted md:mt-6 md:p-6">
        <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-cyan-300">Note di questa versione</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5">
          <li>Fuori da questa versione: Learning, AI Analyst e la sezione Abitudini (rimossa).</li>
          <li>Fitness: inserimento manuale e import/export CSV (Symmetry non ha un'API pubblica).</li>
          <li>I dati non si sincronizzano da soli tra PC e altri dispositivi: usa il backup JSON.</li>
        </ul>
      </section>
    </div>
  );
}

export default SettingsPage;
