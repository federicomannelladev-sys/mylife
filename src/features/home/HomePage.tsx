import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useNavigate } from 'react-router-dom';
import {
  Check,
  ChevronRight,
  Clock,
  Dumbbell,
  GraduationCap,
  PlayCircle,
  Repeat,
  Target,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { db } from '../../db';
import { getSetting } from '../../db/settings';
import type { DayTask } from '../../db/nuovi-tipi';
import { formatLongDate, toISODate } from '../../lib/date';
import { countdownLabel, daysUntil, formatMedia, generalAverage } from '../../lib/stats';
import { todayHabitStats, currentWeekDates } from '../../lib/habits';
import { studyMinutesOn } from '../../lib/insights';
import { IconBadge } from '../../components/ui/IconBadge';
import { LineChart } from '../../components/ui/Charts';
import { QuickAdd } from './QuickAdd';
import { WithoutDays } from './WithoutDays';
import { YearDots } from './YearDots';

const GREEN = '#34d399';
const VIOLET = '#a78bfa';
const BLUE = '#38bdf8';
const ORANGE = '#fb923c';

interface StatCardProps {
  label: string;
  value: string;
  sub: string;
  icon: LucideIcon;
  color: string;
  to: string;
}

function StatCard({ label, value, sub, icon, color, to }: StatCardProps) {
  return (
    <Link
      to={to}
      className="card group flex flex-col gap-3 p-4 transition-transform hover:-translate-y-0.5 md:p-5"
    >
      <div className="flex items-start justify-between">
        <IconBadge icon={icon} color={color} />
        <ChevronRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </div>
      <div>
        <p className="text-[12px] font-medium uppercase tracking-[0.12em] text-muted">{label}</p>
        <p className="num mt-1 text-[30px] leading-none text-white md:text-[34px]">{value}</p>
        <p className="mt-1.5 text-[12px] font-medium" style={{ color }}>
          {sub}
        </p>
      </div>
    </Link>
  );
}

function energyWord(energy: number): string {
  if (energy >= 80) return 'Ottima giornata!';
  if (energy >= 60) return 'Buona giornata';
  if (energy >= 40) return 'Giornata nella media';
  return 'Ricarica le energie';
}

export function HomePage() {
  const navigate = useNavigate();
  const now = new Date();
  const today = toISODate(now);
  const week = currentWeekDates(now);

  const savedName = useLiveQuery(() => getSetting<string>('profile.displayName'), []);
  const displayName = typeof savedName === 'string' && savedName.trim() ? savedName.trim() : 'Fede';

  const tasksToday = useLiveQuery(() => db.tasks.where('date').equals(today).toArray(), [today]) ?? [];
  const allTasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];
  const habits = useLiveQuery(() => db.habits.toArray(), []) ?? [];
  const sessions = useLiveQuery(() => db.sessions.toArray(), []) ?? [];
  const study = useLiveQuery(() => db.studySessions.toArray(), []) ?? [];
  const diary = useLiveQuery(() => db.diary.toArray(), []) ?? [];
  const targets = useLiveQuery(() => db.targets.toArray(), []) ?? [];
  const grades = useLiveQuery(() => db.grades.toArray(), []) ?? [];
  const exams = useLiveQuery(() => db.exams.toArray(), []) ?? [];
  const subjects = useLiveQuery(() => db.subjects.toArray(), []) ?? [];
  const plans = useLiveQuery(() => db.plans.toArray(), []) ?? [];
  const studyGoalSetting = useLiveQuery(() => getSetting<number>('study.dailyGoalMinutes'), []);

  const habitStats = todayHabitStats(habits, today);
  const sessionsToday = sessions.filter((s) => s.date === today);
  const minutesToday = sessionsToday.reduce((sum, s) => sum + s.durationMin, 0);
  const studyMinutes = studyMinutesOn(study, today);
  const studyHours = (studyMinutes / 60).toFixed(1).replace('.', ',');
  const studyGoalMin = typeof studyGoalSetting === 'number' && studyGoalSetting > 0 ? studyGoalSetting : 240;
  const studyGoalHours = (studyGoalMin / 60).toFixed(1).replace(/\.0$/, '').replace('.', ',');
  const diaryToday = diary.find((d) => d.date === today);
  const energy = diaryToday ? Math.round(diaryToday.energy / 10) : null;

  const sortedTasks = [...tasksToday].sort((a, b) => {
    if (!a.time && !b.time) return a.createdAt.localeCompare(b.createdAt);
    if (!a.time) return 1;
    if (!b.time) return -1;
    return a.time.localeCompare(b.time);
  });
  const examsToday = exams.filter((e) => e.dueDate === today);
  const subjectName = (id: string) => subjects.find((s) => s.id === id)?.name ?? 'Materia';

  // Attività degli ultimi 7 giorni (lunedì-domenica della settimana corrente).
  const weekActivity = week.map((date, i) => {
    const value =
      habits.reduce((sum, h) => sum + ((h.completedDates ?? []).includes(date) ? 1 : 0), 0) +
      sessions.filter((s) => s.date === date).length +
      allTasks.filter((t) => t.date === date && t.done).length +
      grades.filter((g) => g.date === date).length +
      (studyMinutesOn(study, date) > 0 ? 1 : 0);
    return { label: ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'][i] ?? '', value };
  });
  const totalActivity = weekActivity.reduce((sum, d) => sum + d.value, 0);
  const completedTargets = targets.filter((t) => t.progress >= 100).length;
  const media = generalAverage(grades);

  // Focus di oggi: prossima verifica, altrimenti primo task da fare, altrimenti prossima scadenza progetto.
  const upcomingExam = [...exams]
    .filter((e) => {
      const d = daysUntil(e.dueDate, now);
      return d !== null && d >= 0;
    })
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];
  const pendingTask = sortedTasks.find((t) => !t.done);
  const upcomingPlan = [...plans]
    .filter((p) => {
      const d = daysUntil(p.dueDate, now);
      return p.progress < 100 && d !== null && d >= 0;
    })
    .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''))[0];

  const focus = upcomingExam
    ? {
        label: 'Prossima verifica',
        title: `${subjectName(upcomingExam.subjectId)}${upcomingExam.title ? ` · ${upcomingExam.title}` : ''}`,
        detail: countdownLabel(upcomingExam.dueDate, now),
        to: '/scuola',
      }
    : pendingTask
      ? {
          label: 'Task di oggi',
          title: pendingTask.title,
          detail: pendingTask.time ? `Ore ${pendingTask.time}` : 'Da fare oggi',
          to: '/oggi',
        }
      : upcomingPlan
        ? {
            label: 'Prossima scadenza',
            title: upcomingPlan.title,
            detail: countdownLabel(upcomingPlan.dueDate, now),
            to: '/progetti',
          }
        : null;

  // Prossimo traguardo (mobile).
  const nextMilestone = upcomingExam
    ? { title: `${subjectName(upcomingExam.subjectId)} · ${upcomingExam.title}`, detail: countdownLabel(upcomingExam.dueDate, now) }
    : upcomingPlan
      ? { title: upcomingPlan.title, detail: countdownLabel(upcomingPlan.dueDate, now) }
      : targets.find((t) => t.progress < 100)
        ? {
            title: targets.find((t) => t.progress < 100)!.title,
            detail: `${targets.find((t) => t.progress < 100)!.progress}% fatto`,
          }
        : null;

  const toggleTask = async (task: DayTask) => {
    await db.tasks.put({ ...task, done: !task.done });
  };

  const todayLabel = formatLongDate(now);

  return (
    <div className="animate-rise space-y-5 md:space-y-6">
      {/* SALUTO */}
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="num text-[30px] leading-tight text-white md:text-[38px]">Ciao {displayName}!</h1>
          <p className="mt-1 text-sm text-muted md:text-[15px]">Continua a costruire la versione migliore di te.</p>
        </div>
        <span className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium capitalize text-muted lg:inline-flex">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          {todayLabel}
        </span>
      </header>

      {/* CARD BENVENUTO (mobile) */}
      <section className="card relative overflow-hidden p-4 lg:hidden" aria-label="Benvenuto">
        <div className="absolute -right-8 -top-10 h-36 w-36 rounded-full bg-fuchsia-500/20 blur-3xl" aria-hidden="true" />
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-fuchsia-300">{todayLabel}</p>
        <p className="num mt-1 text-[22px] text-white">Oggi è il tuo giorno!</p>
        <p className="mt-1 text-[13px] text-muted">
          {habitStats.total > 0
            ? `${habitStats.done} di ${habitStats.total} abitudini fatte oggi.`
            : 'Aggiungi la prima abitudine e inizia da lì.'}
        </p>
      </section>

      {/* QUATTRO CARD */}
      <section className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4" aria-label="Riepilogo di oggi">
        <StatCard
          label="Abitudini oggi"
          value={`${habitStats.done}/${habitStats.total}`}
          sub={habitStats.total === 0 ? 'Nessuna abitudine' : `${habitStats.percent}%`}
          icon={Repeat}
          color={GREEN}
          to="/abitudini"
        />
        <StatCard
          label="Allenamento"
          value={minutesToday > 0 ? `${minutesToday} min` : '—'}
          sub={minutesToday > 0 ? 'Completato' : 'Da fare'}
          icon={Dumbbell}
          color={VIOLET}
          to="/fitness"
        />
        <StatCard
          label="Studio oggi"
          value={studyMinutes > 0 ? `${studyHours} h` : '—'}
          sub={`Obiettivo ${studyGoalHours} h`}
          icon={GraduationCap}
          color={BLUE}
          to="/scuola"
        />
        <StatCard
          label="Energia"
          value={energy === null ? '—' : `${energy}/10`}
          sub={diaryToday ? energyWord(diaryToday.energy) : 'Scrivi nel Diario'}
          icon={Zap}
          color={ORANGE}
          to="/diario"
        />
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.5fr_1fr] lg:gap-6">
        {/* LA TUA GIORNATA */}
        <section className="card flex flex-col p-4 md:p-6" aria-label="La tua giornata">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[17px] font-bold text-white md:text-lg">La tua giornata</h2>
            <Link to="/oggi" className="inline-flex items-center gap-1 text-xs font-semibold brand-text">
              Apri Oggi <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <ul className="mt-4 flex-1 space-y-2">
            {sortedTasks.length === 0 && examsToday.length === 0 && (
              <li className="rounded-2xl border border-dashed border-white/10 px-4 py-8 text-center text-sm text-muted">
                Nessuna attività per oggi. Aggiungi un task in Oggi o scrivilo qui sotto in «Aggiungi in fretta».
              </li>
            )}
            {sortedTasks.map((task) => (
              <li key={task.id} className="flex items-center gap-3 rounded-2xl bg-white/[0.04] px-3.5 py-3">
                <button
                  type="button"
                  onClick={() => void toggleTask(task)}
                  aria-label={task.done ? `Segna come da fare: ${task.title}` : `Segna come fatto: ${task.title}`}
                  aria-pressed={task.done}
                  className={
                    task.done
                      ? 'flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-400 text-slate-950'
                      : 'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/25 text-transparent transition-colors hover:border-emerald-300'
                  }
                >
                  <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                </button>
                <span className={`min-w-0 flex-1 truncate text-[14px] ${task.done ? 'text-muted line-through' : 'text-white'}`}>
                  {task.title}
                </span>
                {task.time && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium text-muted">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {task.time}
                  </span>
                )}
              </li>
            ))}
            {examsToday.map((exam) => (
              <li key={exam.id} className="flex items-center gap-3 rounded-2xl bg-violet-500/10 px-3.5 py-3">
                <GraduationCap className="h-5 w-5 shrink-0 text-violet-300" fill="currentColor" strokeWidth={1.5} aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate text-[14px] text-white">
                  {exam.title} · {subjectName(exam.subjectId)}
                </span>
                {exam.time && <span className="shrink-0 text-[11px] font-medium text-muted">{exam.time}</span>}
              </li>
            ))}
          </ul>
        </section>

        <div className="flex flex-col gap-5 md:gap-6">
          {/* FOCUS DI OGGI */}
          <section className="card relative overflow-hidden p-4 md:p-6" aria-label="Focus di oggi">
            <div className="absolute inset-0 opacity-70" aria-hidden="true">
              <svg viewBox="0 0 400 180" preserveAspectRatio="xMidYMax slice" className="h-full w-full">
                <defs>
                  <linearGradient id="focusMountain" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.55" />
                    <stop offset="100%" stopColor="#6d28d9" stopOpacity="0.05" />
                  </linearGradient>
                  <linearGradient id="focusMountain2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#4c1d95" stopOpacity="0.05" />
                  </linearGradient>
                </defs>
                <circle cx="320" cy="34" r="18" fill="#f9a8d4" opacity="0.5" />
                <path d="M0 170 L90 80 L150 130 L220 60 L300 140 L360 95 L400 130 L400 180 L0 180 Z" fill="url(#focusMountain)" />
                <path d="M0 180 L70 130 L160 165 L250 115 L340 170 L400 140 L400 180 Z" fill="url(#focusMountain2)" />
              </svg>
            </div>
            <div className="relative">
              <p className="label">Focus di oggi</p>
              {focus ? (
                <>
                  <p className="mt-2 text-[17px] font-bold text-white">{focus.title}</p>
                  <p className="mt-1 text-xs text-muted">{focus.label} · {focus.detail}</p>
                </>
              ) : (
                <p className="mt-2 text-sm text-muted">
                  Nessun impegno in programma. Aggiungi un task o una verifica per scegliere il focus.
                </p>
              )}
              <button
                type="button"
                onClick={() => navigate(focus ? focus.to : '/oggi')}
                disabled={!focus}
                className="btn-primary mt-4 min-h-[40px] px-4 py-2 text-xs disabled:cursor-default disabled:opacity-50"
              >
                <PlayCircle className="h-4 w-4" aria-hidden="true" />
                Inizia ora
              </button>
            </div>
          </section>

          {/* STATISTICHE RAPIDE */}
          <section className="card p-4 md:p-6" aria-label="Statistiche rapide">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[17px] font-bold text-white md:text-lg">Statistiche rapide</h2>
              <span className="text-[11px] font-medium text-muted">Questa settimana</span>
            </div>
            <div className="mt-2">
              <LineChart points={weekActivity} height={140} color={VIOLET} ariaLabel="Attività degli ultimi 7 giorni" />
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 border-t border-white/[0.07] pt-3">
              <div>
                <p className="num text-[22px] text-white">{totalActivity}</p>
                <p className="text-[11px] text-muted">Attività totali</p>
              </div>
              <div>
                <p className="num text-[22px] text-white">{completedTargets}</p>
                <p className="text-[11px] text-muted">Obiettivi</p>
              </div>
              <div>
                <p className="num text-[22px] text-white">{media === null ? '—' : formatMedia(media)}</p>
                <p className="text-[11px] text-muted">Media</p>
              </div>
            </div>
          </section>

          {/* PROSSIMO TRAGUARDO (mobile) */}
          {nextMilestone && (
            <section className="card flex items-center gap-3 p-4 lg:hidden" aria-label="Prossimo traguardo">
              <IconBadge icon={Target} color={GREEN} />
              <div className="min-w-0 flex-1">
                <p className="label">Prossimo traguardo</p>
                <p className="mt-0.5 truncate text-sm font-semibold text-white">{nextMilestone.title}</p>
              </div>
              <span className="shrink-0 text-xs font-medium brand-text">{nextMilestone.detail}</span>
            </section>
          )}
        </div>
      </div>

      {/* AGGIUNTA RAPIDA, GIORNI SENZA, PUNTINI */}
      <div className="space-y-5 md:space-y-6">
        <QuickAdd />
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-6">
          <WithoutDays />
          <YearDots />
        </div>
      </div>
    </div>
  );
}

export default HomePage;
