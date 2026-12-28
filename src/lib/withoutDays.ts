import type { ISODate, Timestamp } from '../db/types';
import { getIsoWeekday, toISODate } from './date';

/** Contatore di "Giorni senza": una cosa da evitare e i giorni in cui ha resistito. */
export interface WithoutCounter {
  id: string;
  name: string;
  /** Giorni segnati (ISO YYYY-MM-DD). */
  days: ISODate[];
  createdAt: Timestamp;
}

function shiftDate(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** Legge i contatori dal valore salvato nelle impostazioni, senza fidarsi della forma. */
export function normalizeCounters(value: unknown): WithoutCounter[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
    .filter((item) => typeof item.id === 'string' && typeof item.name === 'string')
    .map((item) => ({
      id: item.id as string,
      name: item.name as string,
      days: Array.isArray(item.days) ? (item.days as unknown[]).filter((d): d is string => typeof d === 'string') : [],
      createdAt: typeof item.createdAt === 'string' ? item.createdAt : '',
    }));
}

/**
 * Giorni di fila senza: conta i giorni consecutivi che finiscono oggi.
 * Se oggi non è ancora segnato, la serie può finire ieri. Se manca un giorno, torna a zero.
 */
export function withoutStreak(days: ISODate[], today: Date = new Date()): number {
  const set = new Set(days);
  let cursor = today;
  if (!set.has(toISODate(cursor))) {
    cursor = shiftDate(cursor, -1);
  }
  let streak = 0;
  while (set.has(toISODate(cursor))) {
    streak += 1;
    cursor = shiftDate(cursor, -1);
  }
  return streak;
}

/** I sette giorni della settimana corrente, da lunedì a domenica. */
export function weekDates(today: Date = new Date()): ISODate[] {
  const weekday = getIsoWeekday(today);
  const monday = shiftDate(today, -(weekday - 1));
  return Array.from({ length: 7 }, (_, i) => toISODate(shiftDate(monday, i)));
}

/** Aggiunge o toglie un giorno dal contatore e restituisce i giorni ordinati. */
export function toggleCounterDay(counter: WithoutCounter, date: ISODate): WithoutCounter {
  const has = counter.days.includes(date);
  const days = has ? counter.days.filter((d) => d !== date) : [...counter.days, date].sort();
  return { ...counter, days };
}

/** Tutti i giorni segnati in tutti i contatori (per accendere i puntini dell'anno). */
export function allWithoutDays(counters: WithoutCounter[]): ISODate[] {
  return counters.flatMap((counter) => counter.days);
}
