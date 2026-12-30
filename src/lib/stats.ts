import type {
  Plan,
  Exam,
  Grade,
  SchoolPeriod,
  Subject,
  Target,
  TrainingSession,
  DiaryEntry,
  DayTask,
} from '../db/nuovi-tipi';
import { SCHOOL_PERIODS } from '../db/nuovi-tipi';
import type { ISODate, Timestamp } from '../db/types';
import { isValidISODate, parseISODateSafe, startOfDay, toISODate } from './date';

/** Media aritmetica semplice (nessun peso). Restituisce null se non ci sono voti. */
export function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

/** Media per materia. */
export function subjectAverages(grades: Grade[]): Map<string, number | null> {
  const bySubject = new Map<string, number[]>();
  for (const g of grades) {
    const list = bySubject.get(g.subjectId) ?? [];
    list.push(g.value);
    bySubject.set(g.subjectId, list);
  }
  const result = new Map<string, number | null>();
  bySubject.forEach((values, subjectId) => result.set(subjectId, average(values)));
  return result;
}

/** Media generale: media di tutti i voti, senza pesi. */
export function generalAverage(grades: Grade[]): number | null {
  return average(grades.map((g) => g.value));
}

/** Periodo di una data ISO: settembre-dicembre = primo trimestre, gennaio in poi = secondo pentamestre. */
export function periodForDate(date: ISODate): SchoolPeriod {
  const match = /^(\d{4})-(\d{2})/.exec(date);
  const month = match ? Number(match[2]) : 0;
  return month >= 9 ? 'trimestre' : 'pentamestre';
}

/** Normalizza un periodo sconosciuto o mancante in base alla data. */
export function normalizePeriod(period: unknown, date: ISODate): SchoolPeriod {
  return SCHOOL_PERIODS.includes(period as SchoolPeriod) ? (period as SchoolPeriod) : periodForDate(date);
}

/** Periodo di un voto (fallback sulla data per i dati vecchi senza periodo). */
export function periodOfGrade(grade: Pick<Grade, 'date'> & { period?: SchoolPeriod }): SchoolPeriod {
  return normalizePeriod(grade.period, grade.date);
}

/** Periodo di una verifica (fallback sulla data per i dati vecchi senza periodo). */
export function periodOfExam(exam: Pick<Exam, 'dueDate'> & { period?: SchoolPeriod }): SchoolPeriod {
  return normalizePeriod(exam.period, exam.dueDate);
}

/** Media per periodo scolastico. */
export function periodAverages(grades: Grade[]): Record<SchoolPeriod, number | null> {
  const result: Record<SchoolPeriod, number | null> = { trimestre: null, pentamestre: null };
  for (const period of SCHOOL_PERIODS) {
    result[period] = generalAverage(grades.filter((g) => periodOfGrade(g) === period));
  }
  return result;
}

/** Formatta una media con virgola italiana e due cifre decimali. */
export function formatMedia(value: number | null): string {
  if (value === null) return '—';
  return value.toFixed(2).replace('.', ',');
}

/** Giorni mancanti da oggi a una data ISO (0 = oggi, negativo = passato). Null se la data non è valida. */
export function daysUntil(date: ISODate | null | undefined, today: Date = new Date()): number | null {
  const target = parseISODateSafe(date);
  if (!target || !(today instanceof Date) || Number.isNaN(today.getTime())) return null;
  const base = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const diffMs = target.getTime() - base.getTime();
  return Math.round(diffMs / 86400000);
}

/** Testo del conto alla rovescia. "senza data" se la data manca o non è valida. */
export function countdownLabel(date: ISODate | null | undefined, today: Date = new Date()): string {
  const days = daysUntil(date, today);
  if (days === null) return 'senza data';
  if (days === 0) return 'oggi';
  if (days === 1) return 'mancano 1 giorno';
  if (days > 1) return `mancano ${days} giorni`;
  if (days === -1) return 'scaduta ieri';
  return `scaduta da ${Math.abs(days)} giorni`;
}

/** Prossime verifiche ordinate per data (solo da oggi in avanti). Le date mancanti o non valide si saltano. */
export function upcomingExams(exams: Exam[], today: Date = new Date()): Exam[] {
  return exams
    .filter((e) => {
      const days = daysUntil(e.dueDate, today);
      return days !== null && days >= 0;
    })
    .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''));
}

/** Serie di giorni allenati consecutivi che finisce oggi o ieri. */
export function workoutStreak(sessions: Pick<TrainingSession, 'date'>[], today: Date = new Date()): number {
  const dates = new Set(sessions.map((s) => s.date));
  let cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  // Se oggi non c'è ancora un allenamento, la serie può partire da ieri.
  if (!dates.has(toISODate(cursor))) {
    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - 1);
  }
  let streak = 0;
  while (dates.has(toISODate(cursor))) {
    streak += 1;
    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - 1);
  }
  return streak;
}

/** Percentuale di obiettivi completati (avanzamento = 100). */
export function completedTargetsPercent(targets: Target[]): number {
  if (targets.length === 0) return 0;
  const completed = targets.filter((t) => t.progress >= 100).length;
  return Math.round((completed / targets.length) * 100);
}

/** Percentuale di task completati in una giornata. */
export function dayPercent(tasks: { done: boolean }[]): number {
  if (tasks.length === 0) return 0;
  const done = tasks.filter((t) => t.done).length;
  return Math.round((done / tasks.length) * 100);
}

/** Etichetta del mood (5 faccine). */
export const MOOD_LABELS: Record<number, string> = {
  1: 'Molto giù',
  2: 'Giù',
  3: 'Nella media',
  4: 'Bene',
  5: 'Ottimo',
};

export const MOOD_EMOJI: Record<number, string> = {
  1: '😞',
  2: '😕',
  3: '😐',
  4: '🙂',
  5: '😄',
};

/** Media energia del diario. */
export function averageEnergy(entries: DiaryEntry[]): number | null {
  return average(entries.map((e) => e.energy));
}

/** Colore stabile per una materia (in base all'indice). */
export function colorForIndex(index: number, palette: readonly string[]): string {
  return palette[index % palette.length] ?? '#a78bfa';
}

export function subjectName(subjects: Subject[], id: string): string {
  return subjects.find((s) => s.id === id)?.name ?? 'Materia eliminata';
}

/** Dati usati per calcolare l'attività giornaliera. */
export interface ActivitySource {
  tasks: Pick<DayTask, 'date' | 'done'>[];
  grades: Pick<Grade, 'date'>[];
  sessions: Pick<TrainingSession, 'date'>[];
  diary: Pick<DiaryEntry, 'date'>[];
  targets: Pick<Target, 'updatedAt' | 'createdAt'>[];
  plans: Pick<Plan, 'updatedAt' | 'createdAt'>[];
}

/** Data (ISO) di un timestamp ISO 8601, nel fuso orario locale. */
function timestampToISODate(timestamp: Timestamp): ISODate {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? '' : toISODate(date);
}

/**
 * Punti di attività per giorno: task completati, voti inseriti, allenamenti,
 * voci di diario, passi su obiettivi e progetti (ultima modifica).
 */
export function activityByDay(source: ActivitySource): Map<ISODate, number> {
  const days = new Map<ISODate, number>();
  const add = (date: ISODate, amount = 1) => {
    if (!isValidISODate(date)) return;
    days.set(date, (days.get(date) ?? 0) + amount);
  };
  for (const task of source.tasks) if (task.done) add(task.date);
  for (const grade of source.grades) add(grade.date);
  for (const session of source.sessions) add(session.date);
  for (const entry of source.diary) add(entry.date);
  for (const target of source.targets) add(timestampToISODate(target.updatedAt || target.createdAt));
  for (const plan of source.plans) add(timestampToISODate(plan.updatedAt || plan.createdAt));
  return days;
}

/** Livello di intensità 0-4 di un giorno (0 = nessuna attività). */
export function activityLevel(value: number): 0 | 1 | 2 | 3 | 4 {
  if (value <= 0) return 0;
  if (value === 1) return 1;
  if (value <= 3) return 2;
  if (value <= 6) return 3;
  return 4;
}

export interface ActivityWeek {
  /** Giorni della settimana, da lunedì a domenica. */
  days: { date: ISODate; value: number; future: boolean }[];
  /** Etichetta del mese da mostrare sopra la colonna (solo quando cambia mese). */
  monthLabel: string | null;
}

export interface ActivitySummary {
  weeks: ActivityWeek[];
  activeDays: number;
  longestStreak: number;
  totalActions: number;
  maxValue: number;
}

/**
 * Griglia di attività tipo GitHub: settimane (lunedì-domenica) negli ultimi
 * `months` mesi, con l'ultima settimana che contiene oggi.
 */
export function activityGrid(
  byDay: Map<ISODate, number>,
  today: Date = new Date(),
  months = 6,
): ActivitySummary {
  const base = startOfDay(today);
  const todayIso = toISODate(base);
  const totalDays = Math.round(months * 30.44);
  const firstDay = new Date(base.getFullYear(), base.getMonth(), base.getDate() - (totalDays - 1));
  // Indietro fino al lunedì della settimana iniziale.
  const offsetToMonday = (firstDay.getDay() + 6) % 7;
  const start = new Date(firstDay.getFullYear(), firstDay.getMonth(), firstDay.getDate() - offsetToMonday);
  // Avanti fino alla domenica della settimana di oggi.
  const offsetToSunday = (7 - ((base.getDay() + 6) % 7) - 1 + 7) % 7;
  const end = new Date(base.getFullYear(), base.getMonth(), base.getDate() + offsetToSunday);

  const weeks: ActivityWeek[] = [];
  const monthFormatter = new Intl.DateTimeFormat('it-IT', { month: 'short' });
  let previousMonth = -1;
  let activeDays = 0;
  let currentStreak = 0;
  let longestStreak = 0;
  let totalActions = 0;
  let maxValue = 0;

  const cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  while (cursor.getTime() <= end.getTime()) {
    const days: ActivityWeek['days'] = [];
    let monthLabel: string | null = null;
    for (let i = 0; i < 7; i += 1) {
      const iso = toISODate(cursor);
      const future = iso > todayIso;
      const value = future ? 0 : (byDay.get(iso) ?? 0);
      if (!future && value > 0) {
        activeDays += 1;
        totalActions += value;
        currentStreak += 1;
        if (currentStreak > longestStreak) longestStreak = currentStreak;
        if (value > maxValue) maxValue = value;
      } else if (!future) {
        currentStreak = 0;
      }
      if (cursor.getMonth() !== previousMonth) {
        previousMonth = cursor.getMonth();
        if (i === 0 || cursor.getDate() <= 7) {
          monthLabel = monthFormatter.format(cursor).replace('.', '').toUpperCase();
        }
      }
      days.push({ date: iso, value, future });
      cursor.setDate(cursor.getDate() + 1);
    }
    weeks.push({ days, monthLabel });
  }

  return { weeks, activeDays, longestStreak, totalActions, maxValue };
}
