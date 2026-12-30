import type { DiaryEntry, DayTask, TrainingSession } from '../db/nuovi-tipi';
import type { ISODate } from '../db/types';
import { isValidISODate, toISODate } from './date';

export const YEAR_DOTS_YEAR = 2027;

/** Dati locali usati per accendere i puntini dell'anno. */
export interface YearDotSource {
  /** Task della giornata (contano solo quelli fatti). */
  tasks: Pick<DayTask, 'date' | 'done'>[];
  /** Allenamenti registrati. */
  sessions: Pick<TrainingSession, 'date'>[];
  /** Voci di diario. */
  diary: Pick<DiaryEntry, 'date'>[];
  /** Giorni segnati in "Giorni senza". */
  withoutDays?: ISODate[];
}

export interface YearDot {
  date: ISODate;
  /** True se il giorno ha almeno una cosa fatta o spuntata. */
  active: boolean;
}

/** Tutti i giorni dell'anno indicato, da gennaio a dicembre. */
export function yearDates(year: number = YEAR_DOTS_YEAR): ISODate[] {
  const dates: ISODate[] = [];
  const cursor = new Date(year, 0, 1);
  while (cursor.getFullYear() === year) {
    dates.push(toISODate(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
}

/** Insieme dei giorni dell'anno con almeno una cosa fatta o spuntata. */
export function activeDaysOfYear(source: YearDotSource, year: number = YEAR_DOTS_YEAR): Set<ISODate> {
  const prefix = `${year}-`;
  const active = new Set<ISODate>();
  const add = (date: ISODate) => {
    if (isValidISODate(date) && date.startsWith(prefix)) active.add(date);
  };
  for (const task of source.tasks) if (task.done) add(task.date);
  for (const session of source.sessions) add(session.date);
  for (const entry of source.diary) add(entry.date);
  for (const day of source.withoutDays ?? []) add(day);
  return active;
}

/** I 365 puntini dell'anno con lo stato acceso/spento. */
export function buildYearDots(source: YearDotSource, year: number = YEAR_DOTS_YEAR): YearDot[] {
  const active = activeDaysOfYear(source, year);
  return yearDates(year).map((date) => ({ date, active: active.has(date) }));
}

/** Conteggio per la scritta "X giorni su 365". */
export function yearDotSummary(dots: YearDot[]): { active: number; total: number } {
  return { active: dots.filter((dot) => dot.active).length, total: dots.length };
}
