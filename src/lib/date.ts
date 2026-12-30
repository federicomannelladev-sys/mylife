import type { ISODate } from '../db/types';

export const DEFAULT_LOCALE = 'it-IT';

/** Converte una data locale nel formato YYYY-MM-DD (senza scarto di fuso orario). */
export function toISODate(date: Date): ISODate {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Restituisce il giorno della settimana in formato ISO: 1 = lunedì ... 7 = domenica. */
export function getIsoWeekday(date: Date): number {
  const day = date.getDay();
  return day === 0 ? 7 : day;
}

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Data per esteso, es. "Lunedì 21 dicembre 2026". Restituisce "" se la data non è valida. */
export function formatLongDate(date: Date, locale: string = DEFAULT_LOCALE): string {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';
  const formatted = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

/** Data breve, es. "21 dic". Accetta anche una data ISO YYYY-MM-DD. Vuota se la data non è valida. */
export function formatShortDate(value: Date | ISODate | null | undefined, locale: string = DEFAULT_LOCALE): string {
  const date = typeof value === 'string' ? parseISODateSafe(value) : value;
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(date);
}

/** Giorno della settimana breve, es. "lun". Accetta anche una data ISO YYYY-MM-DD. Vuoto se la data non è valida. */
export function formatWeekdayShort(value: Date | ISODate | null | undefined, locale: string = DEFAULT_LOCALE): string {
  const date = typeof value === 'string' ? parseISODateSafe(value) : value;
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(date);
}

/**
 * Interpreta YYYY-MM-DD come data locale (mezzanotte locale).
 * Restituisce null per valori vuoti, mancanti o malformati, senza lanciare errori.
 */
export function parseISODateSafe(value: unknown): Date | null {
  if (typeof value !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (year < 1 || date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }
  return date;
}

/** True se il valore è una data ISO YYYY-MM-DD valida. */
export function isValidISODate(value: unknown): value is ISODate {
  return parseISODateSafe(value) !== null;
}

/** Interpreta YYYY-MM-DD come data locale (mezzanotte locale). Lancia un errore se la data non è valida. */
export function parseISODate(value: ISODate): Date {
  const date = parseISODateSafe(value);
  if (!date) {
    throw new Error(`Data ISO non valida: "${value}"`);
  }
  return date;
}

/** Saluto in base all'ora locale. */
export function getGreeting(date: Date): string {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'Buongiorno';
  if (hour >= 12 && hour < 18) return 'Buon pomeriggio';
  return 'Buonasera';
}

/** Ultimi `count` giorni come date ISO, dal più vecchio al più recente (oggi incluso). */
export function getLastNDates(count: number, today: Date = new Date()): ISODate[] {
  const base = startOfDay(today);
  const dates: ISODate[] = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const day = new Date(base.getFullYear(), base.getMonth(), base.getDate() - offset);
    dates.push(toISODate(day));
  }
  return dates;
}
