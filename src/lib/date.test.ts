import { describe, expect, it } from 'vitest';
import {
  formatLongDate,
  formatShortDate,
  formatWeekdayShort,
  getGreeting,
  getIsoWeekday,
  getLastNDates,
  isValidISODate,
  parseISODate,
  parseISODateSafe,
  toISODate,
} from './date';

describe('date utilities', () => {
  it('converte una data locale in YYYY-MM-DD con lo zero iniziale', () => {
    expect(toISODate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(toISODate(new Date(2026, 11, 21, 0, 1))).toBe('2026-12-21');
  });

  it('interpreta YYYY-MM-DD come mezzanotte locale', () => {
    const date = parseISODate('2026-12-21');
    expect(date.getFullYear()).toBe(2026);
    expect(date.getMonth()).toBe(11);
    expect(date.getDate()).toBe(21);
    expect(toISODate(date)).toBe('2026-12-21');
  });

  it('rifiuta una data ISO non valida', () => {
    expect(() => parseISODate('21-12-2026')).toThrow(/non valida/);
    expect(() => parseISODate('2026-02-31')).toThrow(/non valida/);
    expect(() => parseISODate('')).toThrow(/non valida/);
  });

  it('legge date vuote o malformate senza errori e le tratta come nessuna data', () => {
    for (const bad of ['', '21-12-2026', '2026-02-31', '2026-13-01', 'boh', null, undefined]) {
      expect(parseISODateSafe(bad)).toBeNull();
      expect(isValidISODate(bad)).toBe(false);
      expect(formatShortDate(bad as string)).toBe('');
      expect(formatWeekdayShort(bad as string)).toBe('');
    }
    expect(parseISODateSafe('2027-01-05')).not.toBeNull();
    expect(isValidISODate('2027-01-05')).toBe(true);
    expect(formatLongDate(new Date('data storta'))).toBe('');
  });

  it('calcola il giorno della settimana ISO (1 = lunedì, 7 = domenica)', () => {
    expect(getIsoWeekday(new Date(2026, 11, 21))).toBe(1); // lunedì
    expect(getIsoWeekday(new Date(2026, 11, 27))).toBe(7); // domenica
  });

  it('formatta la data per esteso in italiano con la maiuscola iniziale', () => {
    expect(formatLongDate(new Date(2026, 11, 21, 9, 30))).toBe('Lunedì 21 dicembre 2026');
  });

  it('formatta date brevi e giorni della settimana', () => {
    expect(formatShortDate('2026-12-21')).toBe('21 dic');
    expect(formatWeekdayShort('2026-12-21')).toBe('lun');
  });

  it('restituisce il saluto corretto in base all\'ora', () => {
    expect(getGreeting(new Date(2026, 11, 21, 5, 0))).toBe('Buongiorno');
    expect(getGreeting(new Date(2026, 11, 21, 11, 59))).toBe('Buongiorno');
    expect(getGreeting(new Date(2026, 11, 21, 12, 0))).toBe('Buon pomeriggio');
    expect(getGreeting(new Date(2026, 11, 21, 17, 59))).toBe('Buon pomeriggio');
    expect(getGreeting(new Date(2026, 11, 21, 18, 0))).toBe('Buonasera');
    expect(getGreeting(new Date(2026, 11, 21, 4, 59))).toBe('Buonasera');
  });

  it('genera gli ultimi N giorni dal più vecchio al più recente, a cavallo di mese', () => {
    const dates = getLastNDates(7, new Date(2026, 11, 3, 15, 0));
    expect(dates).toEqual([
      '2026-11-27',
      '2026-11-28',
      '2026-11-29',
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
    ]);
  });
});
