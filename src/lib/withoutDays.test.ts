import { describe, expect, it } from 'vitest';
import {
  allWithoutDays,
  normalizeCounters,
  toggleCounterDay,
  weekDates,
  withoutStreak,
  type WithoutCounter,
} from './withoutDays';

const today = new Date(2026, 11, 30, 10, 0); // mercoledì 30 dicembre 2026

describe('giorni senza', () => {
  it('conta i giorni di fila fino a oggi', () => {
    expect(withoutStreak(['2026-12-30', '2026-12-29', '2026-12-28'], today)).toBe(3);
  });

  it('se oggi non è segnato la serie arriva a ieri', () => {
    expect(withoutStreak(['2026-12-29', '2026-12-28'], today)).toBe(2);
  });

  it('se salta un giorno torna a zero', () => {
    expect(withoutStreak(['2026-12-28', '2026-12-27'], today)).toBe(0);
    expect(withoutStreak([], today)).toBe(0);
  });

  it('aggiunge e toglie il giorno di oggi', () => {
    const counter: WithoutCounter = { id: 'c1', name: 'social', days: ['2026-12-29'], createdAt: '' };
    const added = toggleCounterDay(counter, '2026-12-30');
    expect(added.days).toEqual(['2026-12-29', '2026-12-30']);
    const removed = toggleCounterDay(added, '2026-12-30');
    expect(removed.days).toEqual(['2026-12-29']);
  });

  it('calcola la settimana da lunedì a domenica e legge i dati salvati con sicurezza', () => {
    expect(weekDates(today)).toEqual([
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
    ]);
    expect(normalizeCounters('rotto')).toEqual([]);
    expect(normalizeCounters([{ id: 'c1', name: 'dolci', days: ['2027-01-01', 3] }])).toEqual([
      { id: 'c1', name: 'dolci', days: ['2027-01-01'], createdAt: '' },
    ]);
    expect(allWithoutDays([{ id: 'c1', name: 'a', days: ['2027-01-01'], createdAt: '' }, { id: 'c2', name: 'b', days: ['2027-01-02'], createdAt: '' }])).toEqual([
      '2027-01-01',
      '2027-01-02',
    ]);
  });
});
