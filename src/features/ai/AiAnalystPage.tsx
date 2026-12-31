import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import {
  BrainCircuit,
  Dumbbell,
  Flame,
  GraduationCap,
  Lightbulb,
  Repeat,
  Target,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';
import { db } from '../../db';
import { buildWeeklyAnalysis } from '../../lib/insights';
import { IconBadge } from '../../components/ui/IconBadge';
import { LineChart } from '../../components/ui/Charts';
import { ProgressRing } from '../../components/ui/ProgressRing';
import { Link } from 'react-router-dom';

const TONES: Record<string, { color: string; icon: LucideIcon }> = {
  green: { color: '#34d399', icon: TrendingUp },
  violet: { color: '#a78bfa', icon: Dumbbell },
  blue: { color: '#38bdf8', icon: GraduationCap },
  orange: { color: '#fb923c', icon: Flame },
};

const INSIGHT_ICONS: Record<string, LucideIcon> = {
  study: GraduationCap,
  workouts: Dumbbell,
  habits: Repeat,
  school: Target,
  tasks: Target,
  plans: Target,
};

export function AiAnalystPage() {
  const today = useMemo(() => new Date(), []);
  const habits = useLiveQuery(() => db.habits.toArray(), []) ?? [];
  const sessions = useLiveQuery(() => db.sessions.toArray(), []) ?? [];
  const tasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];
  const grades = useLiveQuery(() => db.grades.toArray(), []) ?? [];
  const exams = useLiveQuery(() => db.exams.toArray(), []) ?? [];
  const study = useLiveQuery(() => db.studySessions.toArray(), []) ?? [];
  const plans = useLiveQuery(() => db.plans.toArray(), []) ?? [];
  const targets = useLiveQuery(() => db.targets.toArray(), []) ?? [];
  const diary = useLiveQuery(() => db.diary.toArray(), []) ?? [];

  const analysis = useMemo(
    () =>
      buildWeeklyAnalysis({
        today,
        habits,
        sessions,
        tasks,
        grades,
        exams,
        study,
        plans,
        targets,
        diary,
      }),
    [today, habits, sessions, tasks, grades, exams, study, plans, targets, diary],
  );

  return (
    <div className="animate-rise space-y-5 md:space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="label brand-text">AI Analyst</p>
          <h1 className="num mt-1 flex items-center gap-2 text-[28px] leading-none text-white md:text-[34px]">
            <BrainCircuit className="h-7 w-7 brand-text" fill="currentColor" strokeWidth={1.5} aria-hidden="true" />
            Analisi settimanale
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            Calcolata solo dai tuoi dati locali. Nessun servizio esterno, nessun numero inventato.
          </p>
        </div>
      </header>

      {!analysis.hasData ? (
        <section className="card px-5 py-12 text-center" aria-label="Nessun dato per l'analisi">
          <IconBadge icon={Target} color="#a78bfa" size="lg" className="mx-auto" />
          <h2 className="mt-4 text-lg font-bold text-white">Ancora nessun dato da analizzare</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Registra un&apos;abitudine, un allenamento o una sessione di studio. L&apos;analisi comparirà qui con i tuoi
            numeri reali.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link to="/abitudini" className="btn-primary">
              Aggiungi un&apos;abitudine
            </Link>
            <Link to="/fitness" className="btn-ghost">
              Registra un allenamento
            </Link>
          </div>
        </section>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_1.4fr] lg:gap-6">
            <section className="card flex flex-col items-center p-5 md:p-6" aria-label="Riepilogo settimanale">
              <h2 className="self-start text-[17px] font-bold text-white md:text-lg">Riepilogo settimanale</h2>
              <div className="mt-4 w-[200px]">
                <ProgressRing
                  percent={analysis.score ?? 0}
                  size={200}
                  stroke={15}
                  from="#a78bfa"
                  to="#38bdf8"
                  label="Punteggio della settimana"
                >
                  <span className="num text-[44px] leading-none text-white">{analysis.score ?? 0}%</span>
                  <span className="mt-1 text-xs font-medium text-muted">questa settimana</span>
                </ProgressRing>
              </div>
              <p className="mt-4 text-center text-xs leading-relaxed text-muted">
                Media dei punteggi reali: abitudini, allenamenti, studio, scuola e task.
              </p>
            </section>

            <section className="card p-5 md:p-6" aria-label="Grafico settimanale">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[17px] font-bold text-white md:text-lg">Attività della settimana</h2>
                <span className="text-xs font-medium text-muted">Lun - Dom</span>
              </div>
              <div className="mt-4">
                <LineChart
                  points={analysis.week.map((d) => ({ label: d.label, value: d.value }))}
                  height={200}
                  color="#a78bfa"
                  ariaLabel="Azioni registrate ogni giorno della settimana"
                />
              </div>
              <p className="mt-2 text-[11px] text-muted">
                Somma di spunte abitudini, allenamenti, task completati, voti, studio e diario.
              </p>
            </section>
          </div>

          <section aria-label="Insight della settimana">
            <h2 className="mb-3 text-[17px] font-bold text-white md:text-lg">Tre insight</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {analysis.insights.map((insight) => {
                const tone = TONES[insight.tone] ?? TONES.violet!;
                const Icon = INSIGHT_ICONS[insight.id] ?? tone.icon;
                return (
                  <article key={insight.id} className="card p-4 md:p-5">
                    <IconBadge icon={Icon} color={tone.color} />
                    <h3 className="mt-3 text-[15px] font-bold text-white">{insight.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted">{insight.text}</p>
                  </article>
                );
              })}
              {analysis.insights.length === 0 && (
                <p className="card p-5 text-sm text-muted md:col-span-3">
                  Non ci sono ancora abbastanza dati questa settimana per tre insight.
                </p>
              )}
            </div>
          </section>

          <section className="card flex items-start gap-4 p-5 md:p-6" aria-label="Suggerimento">
            <IconBadge icon={Lightbulb} color="#facc15" size="lg" />
            <div>
              <h2 className="text-[15px] font-bold text-white">Suggerimento</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">{analysis.suggestion}</p>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default AiAnalystPage;
