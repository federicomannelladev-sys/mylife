import { useCallback, useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, Monitor, Moon, Palette, RefreshCw, Sun, Upload, User } from 'lucide-react';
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
import { getSetting, setSetting } from '../../db/settings';
import {
  ACCENTS,
  BACKGROUNDS,
  useTheme,
  type AccentId,
  type BackgroundId,
} from '../theme/ThemeProvider';
import { cn } from '../../lib/cn';

const THEME_OPTIONS = [
  { id: 'light', label: 'Chiaro', icon: Sun },
  { id: 'dark', label: 'Scuro', icon: Moon },
  { id: 'system', label: 'Auto', icon: Monitor },
] as const;

export function SettingsPage() {
  const { preference, setPreference, accent, setAccent, background, setBackground } = useTheme();
  const savedName = useLiveQuery(() => getSetting<string>('profile.displayName'), []);
  const [nameDraft, setNameDraft] = useState('');
  const [savedNameMessage, setSavedNameMessage] = useState('');

  const [isImporting, setIsImporting] = useState(false);
  const [status, setStatus] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
  const [pending, setPending] = useState<{ backup: BackupFile; summary: BackupSummary } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (typeof savedName === 'string') setNameDraft(savedName);
  }, [savedName]);

  useEffect(() => {
    if (window.location.hash === '#sincronizza') {
      document.getElementById('sincronizza')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const saveName = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = nameDraft.trim() || 'Fede';
    await setSetting('profile.displayName', clean);
    setNameDraft(clean);
    setSavedNameMessage('Nome salvato.');
    window.setTimeout(() => setSavedNameMessage(''), 2000);
  };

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
    <div className="animate-rise mx-auto max-w-4xl space-y-5 md:space-y-6">
      <header>
        <p className="label brand-text">Impostazioni</p>
        <h1 className="num mt-1 text-[28px] leading-none text-white md:text-[34px]">I tuoi dati</h1>
        <p className="mt-1.5 text-sm text-muted">
          Tutto resta sul tuo dispositivo. Scegli aspetto, profilo e backup.
        </p>
      </header>

      {/* TEMA */}
      <section className="card p-4 md:p-6" aria-label="Tema">
        <div className="flex items-center gap-2">
          <Sun className="h-4 w-4 brand-text" aria-hidden="true" />
          <h2 className="text-[17px] font-bold text-white md:text-lg">Tema</h2>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2.5">
          {THEME_OPTIONS.map((option) => {
            const Icon = option.icon;
            const active = preference === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setPreference(option.id)}
                aria-pressed={active}
                className={cn(
                  'flex min-h-[64px] flex-col items-center justify-center gap-1.5 rounded-2xl border text-sm font-semibold transition-colors',
                  active
                    ? 'border-transparent brand-gradient text-white shadow-glow'
                    : 'border-white/10 bg-white/[0.04] text-muted hover:text-white',
                )}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                {option.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* COLORE PRINCIPALE */}
      <section className="card p-4 md:p-6" aria-label="Colore principale">
        <div className="flex items-center gap-2">
          <Palette className="h-4 w-4 brand-text" aria-hidden="true" />
          <h2 className="text-[17px] font-bold text-white md:text-lg">Colore principale</h2>
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          {ACCENTS.map((option) => {
            const active = accent === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setAccent(option.id as AccentId)}
                aria-pressed={active}
                aria-label={`Colore ${option.label}`}
                className={cn(
                  'flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold transition-all',
                  active ? 'border-white/50 bg-white/10 text-white' : 'border-white/10 bg-white/[0.03] text-muted hover:text-white',
                )}
              >
                <span
                  className="h-5 w-5 rounded-full"
                  style={{ background: `linear-gradient(135deg, ${option.from}, ${option.to})` }}
                />
                {option.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* SFONDO */}
      <section className="card p-4 md:p-6" aria-label="Sfondo">
        <h2 className="text-[17px] font-bold text-white md:text-lg">Sfondo</h2>
        <div className="mt-4 grid grid-cols-3 gap-2.5">
          {BACKGROUNDS.map((option) => {
            const active = background === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setBackground(option.id as BackgroundId)}
                aria-pressed={active}
                className={cn(
                  'overflow-hidden rounded-2xl border text-left transition-all',
                  active ? 'border-white/60 ring-2 ring-white/30' : 'border-white/10 hover:border-white/25',
                )}
              >
                <span
                  className="block h-16 w-full"
                  style={{
                    background:
                      option.id === 'crepuscolo'
                        ? 'linear-gradient(180deg, #4c1d95 0%, #be185d 55%, #1e1b4b 100%)'
                        : option.id === 'notte'
                          ? 'linear-gradient(180deg, #0d1230 0%, #1e3a8a 60%, #04040c 100%)'
                          : 'linear-gradient(180deg, #0c2436 0%, #0d9488 60%, #050912 100%)',
                  }}
                />
                <span className="block px-3 py-2 text-xs font-semibold text-white">{option.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* PROFILO */}
      <section className="card p-4 md:p-6" aria-label="Profilo">
        <div className="flex items-center gap-2">
          <User className="h-4 w-4 brand-text" aria-hidden="true" />
          <h2 className="text-[17px] font-bold text-white md:text-lg">Profilo</h2>
        </div>
        <form onSubmit={saveName} className="mt-4 flex flex-col gap-2.5 md:flex-row md:items-end">
          <label className="flex flex-1 flex-col gap-1.5 text-xs text-muted">
            Nome mostrato nella Home
            <input
              className="field"
              value={nameDraft}
              placeholder="Fede"
              onChange={(e) => setNameDraft(e.target.value)}
              aria-label="Nome profilo"
            />
          </label>
          <button type="submit" className="btn-primary">
            Salva nome
          </button>
        </form>
        {savedNameMessage && <p className="mt-2 text-xs font-medium text-emerald-300">{savedNameMessage}</p>}
      </section>

      {/* SINCROCZNIZZA */}
      <section id="sincronizza" className="card p-4 md:p-6" aria-label="Sincronizzazione">
        <div className="flex items-center gap-2">
          <RefreshCw className="h-4 w-4 brand-text" aria-hidden="true" />
          <h2 className="text-[17px] font-bold text-white md:text-lg">Sincronizza</h2>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          MYLIFE funziona offline e non ha un server: i dati non si sincronizzano da soli tra telefono e PC.
          Per portarli su un altro dispositivo, esporta il backup qui sotto e importalo sull&apos;altro dispositivo.
        </p>
      </section>

      {/* BACKUP */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-6">
        <section className="card p-4 md:p-6" aria-label="Esporta backup">
          <h2 className="text-[17px] font-bold text-white md:text-lg">Esporta backup</h2>
          <p className="mt-2 text-sm text-muted">
            Scarica un file JSON con scuola, fitness, abitudini, apprendimento, obiettivi, progetti, diario, task e impostazioni.
          </p>
          <button type="button" onClick={handleExport} className="btn-primary mt-4">
            <Download className="h-4 w-4" aria-hidden="true" />
            Esporta backup
          </button>
        </section>

        <section className="card p-4 md:p-6" aria-label="Importa backup">
          <h2 className="text-[17px] font-bold text-white md:text-lg">Importa backup</h2>
          <p className="mt-2 text-sm text-muted">
            Ripristina i dati da un file JSON esportato da MYLIFE. L&apos;operazione sostituisce i dati attuali.
          </p>
          <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={handleFile} />
          <button type="button" onClick={() => fileRef.current?.click()} className="btn-ghost mt-4">
            <Upload className="h-4 w-4" aria-hidden="true" />
            Scegli file…
          </button>

          {pending && (
            <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-sm">
              <p className="font-medium text-white">Contenuto del backup</p>
              <p className="mt-2 text-xs leading-relaxed text-muted">
                {pending.summary.subjects} materie, {pending.summary.grades} voti, {pending.summary.exams} verifiche,{' '}
                {pending.summary.sessions} allenamenti, {pending.summary.habits} abitudini, {pending.summary.learning} corsi,{' '}
                {pending.summary.targets} obiettivi, {pending.summary.plans} progetti, {pending.summary.diary} voci di diario,{' '}
                {pending.summary.tasks} task. Totale {pending.summary.totalRecords} record.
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
          className={`rounded-2xl px-5 py-3 text-sm ${
            status.tone === 'ok'
              ? 'border border-emerald-400/20 bg-emerald-400/10 text-emerald-200'
              : 'border border-rose-400/20 bg-rose-400/10 text-rose-200'
          }`}
        >
          {status.text}
        </p>
      )}
    </div>
  );
}

export default SettingsPage;
