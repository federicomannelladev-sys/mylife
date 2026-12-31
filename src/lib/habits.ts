import type { Habit } from '../db/types';
import type { ISODate } from '../db/types';
import { getIsoWeekday, isValidISODate, parseISODateSafe, toISODate } from './date';

export const HABIT_COLORS = ['#34d399', '#a78bfa', '#38bdf8', '#fb923c', '#f472b6', '#facc15'] as const;
export const DEFAULT_HABIT_POINTS = 12;

export function habitPoints(habit: Habit): number {
  return typeof habit.points === 'number' && habit.points > 0 ? habit.points : DEFAULT_HABIT_POINTS;
}

/** Regola leggibile: "Ogni giorno +12 punti" oppure "3 volte a settimana". */
export function habitRuleLabel(habit: Habit): string {
  if (habit.perWeek && habit.perWeek < 7) {
    return `${habit.perWeek} ${habit.perWeek === 1 ? 'volta' : 'volte'} a settimana`;
  }
  return `Ogni giorno +${habitPoints(habit)} punti`;
}

export function isDailyHabit(habit: Habit): boolean {
  return !habit.perWeek || habit.perWeek >= 7;
}

/** True se l'abitudine è prevista in questo giorno (le flessibili sono sempre disponibili). */
export function isScheduledOn(habit: Habit, dateIso: ISODate): boolean {
  if (!isValidISODate(dateIso)) return false;
  if (!isDailyHabit(habit)) return true;
  const date = parseISODateSafe(dateIso);
  if (!date) return false;
  const weekday = getIsoWeekday(date);
  const schedule = Array.isArray(habit.schedule) && habit.schedule.length > 0 ? habit.schedule : [1, 2, 3, 4, 5, 6, 7];
  return schedule.includes(weekday);
}

export function isCompletedOn(habit: Habit, dateIso: ISODate): boolean {
  return Array.isArray(habit.completedDates) && habit.completedDates.includes(dateIso);
}

export function activeHabits(habits: Habit[]): Habit[] {
  return habits.filter((h) => !h.archivedAt);
}

/** Abitudini previste oggi e quante sono già fatte. */
export function todayHabitStats(habits: Habit[], dateIso: ISODate) {
  const due = activeHabits(habits).filter((h) => isScheduledOn(h, dateIso));
  const done = due.filter((h) => isCompletedOn(h, dateIso)).length;
  const total = due.length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  return { done, total, percent };
}

function shift(dateIso: ISODate, days: number): ISODate | null {
  const date = parseISODateSafe(dateIso);
  if (!date) return null;
  return toISODate(new Date(date.getFullYear(), date.getMonth(), date.getDate() + days));
}

/** Serie di giorni (abitudini quotidiane) o di settimane (abitudini flessibili) di fila. */
export function habitStreak(habit: Habit, todayIso: ISODate): number {
  if (!isDailyHabit(habit)) {
    // Settimane consecutive in cui il target perWeek è raggiunto.
    const target = habit.perWeek ?? 3;
    const today = parseISODateSafe(todayIso);
    if (!today) return 0;
    const completed = new Set(habit.completedDates ?? []);
    const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - ((today.getDay() + 6) % 7));
    let streak = 0;
    let cursor = monday;
    for (let week = 0; week < 520; week += 1) {
      let count = 0;
      for (let d = 0; d < 7; d += 1) {
        const iso = toISODate(new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + d));
        if (completed.has(iso)) count += 1;
      }
      if (count >= target) {
        streak += 1;
      } else if (week > 0) {
        break;
      } else {
        // Settimana in corso non ancora completa: si continua a guardare indietro.
      }
      cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - 7);
      if (cursor.getFullYear() < 2000) break;
    }
    return streak;
  }

  let cursor: ISODate | null = todayIso;
  // Se oggi non è ancora fatto, la serie può partire da ieri.
  if (!isCompletedOn(habit, todayIso)) {
    cursor = shift(todayIso, -1);
  }
  let streak = 0;
  let guard = 0;
  while (cursor && guard < 1000) {
    if (!isScheduledOn(habit, cursor)) {
      cursor = shift(cursor, -1);
      guard += 1;
      continue;
    }
    if (isCompletedOn(habit, cursor)) {
      streak += 1;
      cursor = shift(cursor, -1);
      guard += 1;
    } else {
      break;
    }
  }
  return streak;
}

/** Percentuale di completamento delle abitudini in un insieme di giorni (giorni passati o oggi). */
export function rangeHabitPercent(habits: Habit[], dates: ISODate[]): { percent: number; done: number; due: number } {
  const active = activeHabits(habits);
  let done = 0;
  let due = 0;
  for (const date of dates) {
    for (const habit of active) {
      if (!isScheduledOn(habit, date)) continue;
      due += 1;
      if (isCompletedOn(habit, date)) done += 1;
    }
  }
  return { percent: due === 0 ? 0 : Math.round((done / due) * 100), done, due };
}

/** Ultimi 7 giorni (lunedì-domenica della settimana corrente) come date ISO. */
export function currentWeekDates(today: Date): ISODate[] {
  const weekdayIndex = (today.getDay() + 6) % 7; // lunedì = 0
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - weekdayIndex);
  return Array.from({ length: 7 }, (_, i) => toISODate(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i)));
}

/** Percentuale per ognuno dei 7 giorni della settimana corrente. */
export function weekHabitBars(habits: Habit[], week: ISODate[], todayIso: ISODate): { date: ISODate; percent: number; future: boolean }[] {
  const active = activeHabits(habits);
  return week.map((date) => {
    if (date > todayIso) return { date, percent: 0, future: true };
    let due = 0;
    let done = 0;
    for (const habit of active) {
      if (!isScheduledOn(habit, date)) continue;
      due += 1;
      if (isCompletedOn(habit, date)) done += 1;
    }
    return { date, percent: due === 0 ? 0 : Math.round((done / due) * 100), future: false };
  });
}

/** Attività recenti: ultimi completamenti dalle abitudini, dal più recente. */
export function recentCompletions(habits: Habit[], limit = 6): { habit: Habit; date: ISODate }[] {
  const items: { habit: Habit; date: ISODate }[] = [];
  for (const habit of habits) {
    for (const date of habit.completedDates ?? []) {
      if (isValidISODate(date)) items.push({ habit, date });
    }
  }
  return items.sort((a, b) => b.date.localeCompare(a.date)).slice(0, limit);
}

/** Aggiunge o toglie il completamento di oggi. */
export function toggleHabitDate(habit: Habit, dateIso: ISODate): Habit {
  const dates = new Set(habit.completedDates ?? []);
  if (dates.has(dateIso)) dates.delete(dateIso);
  else dates.add(dateIso);
  return { ...habit, completedDates: [...dates].sort(), updatedAt: new Date().toISOString() };
}

/** Giorni del mese in griglia (lunedì = 0), null per le celle vuote. */
export function monthMatrix(year: number, month: number): (ISODate | null)[] {
  const first = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const offset = (first.getDay() + 6) % 7;
  const cells: (ISODate | null)[] = Array.from({ length: offset }, () => null);
  for (let d = 1; d <= daysInMonth; d += 1) {
    cells.push(toISODate(new Date(year, month, d)));
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}
