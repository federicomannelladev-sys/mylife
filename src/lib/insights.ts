import type { Habit } from '../db/types';
import type {
  DayTask,
  DiaryEntry,
  Exam,
  Grade,
  Plan,
  StudySession,
  Target,
  TrainingSession,
} from '../db/nuovi-tipi';
import { isValidISODate, toISODate } from './date';
import { activeHabits } from './habits';
import { generalAverage, workoutStreak } from './stats';

export interface InsightInput {
  today: Date;
  habits: Habit[];
  sessions: TrainingSession[];
  tasks: DayTask[];
  grades: Grade[];
  exams: Exam[];
  study: StudySession[];
  plans: Plan[];
  targets: Target[];
  diary: DiaryEntry[];
}

export interface Insight {
  id: string;
  tone: 'green' | 'violet' | 'blue' | 'orange';
  title: string;
  text: string;
}

export interface WeeklyAnalysis {
  hasData: boolean;
  score: number | null;
  week: { date: string; label: string; value: number }[];
  insights: Insight[];
  suggestion: string;
}

const DAY_LABELS = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];

function shiftIso(base: Date, days: number): string {
  return toISODate(new Date(base.getFullYear(), base.getMonth(), base.getDate() + days));
}

/** Lunedì della settimana che contiene `date`. */
function mondayOf(date: Date): Date {
  const offset = (date.getDay() + 6) % 7;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - offset);
}

function sumMinutesByDay(study: StudySession[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const s of study) {
    if (!isValidISODate(s.date) || !Number.isFinite(s.minutes)) continue;
    map.set(s.date, (map.get(s.date) ?? 0) + s.minutes);
  }
  return map;
}

function validSessions(sessions: TrainingSession[]): TrainingSession[] {
  return sessions.filter((s) => isValidISODate(s.date));
}

/** Analisi settimanale calcolata solo dai dati locali. Nessun numero inventato. */
export function buildWeeklyAnalysis(input: InsightInput): WeeklyAnalysis {
  const today = input.today;
  const todayIso = toISODate(today);
  const monday = mondayOf(today);
  const thisWeekDates = Array.from({ length: 7 }, (_, i) =>
    toISODate(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i)),
  );
  const lastWeekDates = thisWeekDates.map((_, i) => shiftIso(monday, i - 7));
  const thisWeekSet = new Set(thisWeekDates);

  const habits = activeHabits(input.habits);
  const sessions = validSessions(input.sessions);
  const studyMap = sumMinutesByDay(input.study);

  const studyThis = thisWeekDates.reduce((sum, d) => sum + (studyMap.get(d) ?? 0), 0);
  const studyLast = lastWeekDates.reduce((sum, d) => sum + (studyMap.get(d) ?? 0), 0);

  const workoutsThis = new Set(sessions.filter((s) => thisWeekSet.has(s.date)).map((s) => s.date)).size;
  const streak = workoutStreak(sessions, today);

  let habitDone = 0;
  let habitDue = 0;
  for (const date of thisWeekDates.filter((d) => d <= todayIso)) {
    const weekday = new Date(`${date}T12:00:00`).getDay();
    const isoWeekday = weekday === 0 ? 7 : weekday;
    for (const habit of habits) {
      const flexible = !habit.perWeek || habit.perWeek >= 7;
      const scheduled = flexible ? true : (habit.schedule?.length ? habit.schedule : [1, 2, 3, 4, 5, 6, 7]).includes(isoWeekday);
      if (!scheduled) continue;
      habitDue += 1;
      if ((habit.completedDates ?? []).includes(date)) habitDone += 1;
    }
  }
  const habitPercent = habitDue === 0 ? null : Math.round((habitDone / habitDue) * 100);

  const tasksThis = input.tasks.filter((t) => thisWeekSet.has(t.date));
  const tasksDone = tasksThis.filter((t) => t.done).length;
  const tasksPercent = tasksThis.length === 0 ? null : Math.round((tasksDone / tasksThis.length) * 100);

  const gradesThis = input.grades.filter((g) => thisWeekSet.has(g.date));
  const media = generalAverage(gradesThis) ?? generalAverage(input.grades.filter((g) => isValidISODate(g.date)));

  // Attività giornaliera reale (conteggio azioni del giorno).
  const week = thisWeekDates.map((date, i) => {
    const value =
      habits.reduce((sum, h) => sum + ((h.completedDates ?? []).includes(date) ? 1 : 0), 0) +
      sessions.filter((s) => s.date === date).length +
      input.tasks.filter((t) => t.date === date && t.done).length +
      input.grades.filter((g) => g.date === date).length +
      (studyMap.get(date) ? 1 : 0) +
      input.diary.filter((d) => d.date === date).length;
    return { date, label: DAY_LABELS[i] ?? '', value };
  });

  // Punteggio settimanale: media dei componenti che hanno dati reali.
  const components: { key: string; value: number; label: string }[] = [];
  if (habitPercent !== null) components.push({ key: 'habits', value: habitPercent, label: 'Abitudini' });
  components.push({ key: 'workouts', value: Math.min(100, Math.round((workoutsThis / 4) * 100)), label: 'Allenamenti' });
  if (studyThis > 0) {
    const goal = 4 * 60 * 7; // 28 ore a settimana
    components.push({ key: 'study', value: Math.min(100, Math.round((studyThis / goal) * 100)), label: 'Studio' });
  }
  if (media !== null) components.push({ key: 'school', value: Math.min(100, Math.round(media * 10)), label: 'Scuola' });
  if (tasksPercent !== null) components.push({ key: 'tasks', value: tasksPercent, label: 'Task' });

  const hasData = components.some((c) => c.value > 0) || habitDue > 0 || sessions.length > 0 || input.study.length > 0 || input.grades.length > 0;
  const score = components.length === 0 ? null : Math.round(components.reduce((s, c) => s + c.value, 0) / components.length);

  const insights: Insight[] = [];

  // 1. Studio rispetto alla settimana scorsa.
  if (studyThis > 0 || studyLast > 0) {
    if (studyLast > 0) {
      const delta = Math.round(((studyThis - studyLast) / studyLast) * 100);
      const sign = delta > 0 ? '+' : '';
      const hours = (studyThis / 60).toFixed(1).replace('.', ',');
      insights.push({
        id: 'study',
        tone: delta >= 0 ? 'blue' : 'orange',
        title: 'Studio',
        text: `${sign}${delta}% di studio rispetto alla settimana scorsa (${hours} h questa settimana).`,
      });
    } else {
      const hours = (studyThis / 60).toFixed(1).replace('.', ',');
      insights.push({
        id: 'study',
        tone: 'blue',
        title: 'Studio',
        text: `${hours} h di studio questa settimana. La settimana scorsa non c'erano sessioni registrate.`,
      });
    }
  }

  // 2. Costanza allenamenti.
  if (sessions.length > 0) {
    insights.push({
      id: 'workouts',
      tone: 'violet',
      title: 'Allenamenti',
      text:
        workoutsThis === 0
          ? `Nessun allenamento questa settimana. Serie attuale: ${streak} ${streak === 1 ? 'giorno' : 'giorni'}.`
          : `${workoutsThis} ${workoutsThis === 1 ? 'allenamento' : 'allenamenti'} questa settimana, serie di ${streak} ${streak === 1 ? 'giorno' : 'giorni'}.`,
    });
  }

  // 3. Abitudini.
  if (habitPercent !== null) {
    insights.push({
      id: 'habits',
      tone: habitPercent >= 70 ? 'green' : 'orange',
      title: 'Abitudini',
      text: `${habitDone} di ${habitDue} spunte questa settimana (${habitPercent}%).`,
    });
  }

  // Riempimento: scuola, task, diario, progetti.
  if (insights.length < 3) {
    if (media !== null) {
      insights.push({
        id: 'school',
        tone: 'green',
        title: 'Media',
        text: `Media scolastica ${media.toFixed(2).replace('.', ',')}${gradesThis.length > 0 ? ` (${gradesThis.length} ${gradesThis.length === 1 ? 'voto' : 'voti'} questa settimana)` : ''}.`,
      });
    } else if (tasksPercent !== null) {
      insights.push({
        id: 'tasks',
        tone: 'green',
        title: 'Task',
        text: `${tasksDone} di ${tasksThis.length} task completati questa settimana (${tasksPercent}%).`,
      });
    } else if (input.plans.length > 0) {
      const active = input.plans.filter((p) => p.progress < 100);
      insights.push({
        id: 'plans',
        tone: 'violet',
        title: 'Progetti',
        text: `${active.length} ${active.length === 1 ? 'progetto attivo' : 'progetti attivi'} su ${input.plans.length}.`,
      });
    }
  }

  // Suggerimento: si basa sul componente più debole con dati reali.
  let suggestion: string;
  if (!hasData) {
    suggestion = "Aggiungi un'abitudine, un allenamento o una sessione di studio: l'analisi userà solo i tuoi dati reali.";
  } else {
    const sorted = [...components].sort((a, b) => a.value - b.value);
    const weakest = sorted[0];
    if (!weakest) {
      suggestion = 'Continua a registrare le tue attività per vedere suggerimenti più precisi.';
    } else if (weakest.key === 'habits') {
      suggestion = 'Le abitudini sono la parte più bassa della settimana: spunta oggi quelle previste nella sezione Abitudini.';
    } else if (weakest.key === 'workouts') {
      suggestion = 'Gli allenamenti sono indietro: registra una sessione nella sezione Fitness.';
    } else if (weakest.key === 'study') {
      suggestion = 'Lo studio è sotto il ritmo settimanale: aggiungi una sessione nella sezione Scuola.';
    } else if (weakest.key === 'school') {
      suggestion = 'La media può salire: inserisci i prossimi voti e controlla le verifiche in programma nella sezione Scuola.';
    } else {
      suggestion = 'Completa i task di oggi nella sezione Oggi per far salire la costanza.';
    }
  }

  return {
    hasData,
    score: hasData ? score : null,
    week,
    insights: insights.slice(0, 3),
    suggestion,
  };
}

/** Minuti di studio di un giorno. */
export function studyMinutesOn(study: StudySession[], dateIso: string): number {
  return study.filter((s) => s.date === dateIso).reduce((sum, s) => sum + s.minutes, 0);
}
