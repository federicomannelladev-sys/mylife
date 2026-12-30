import { describe, expect, it } from 'vitest';
import { buildYearDots, yearDates, yearDotSummary, YEAR_DOTS_YEAR } from './yearDots';

describe('puntini dell\'anno', () => {
  it('genera 365 giorni per il 2027', () => {
    const dates = yearDates(YEAR_DOTS_YEAR);
    expect(dates).toHaveLength(365);
    expect(dates[0]).toBe('2027-01-01');
    expect(dates[dates.length - 1]).toBe('2027-12-31');
  });

  it('accende un giorno con un task fatto, un allenamento, una voce di diario o un giorno senza', () => {
    const dots = buildYearDots({
      tasks: [
        { date: '2027-01-05', done: true },
        { date: '2027-01-06', done: false },
        { date: '2026-12-31', done: true },
      ],
      sessions: [{ date: '2027-02-01' }],
      diary: [{ date: '2027-02-01' }, { date: '2027-03-10' }],
      withoutDays: ['2027-04-02'],
    });
    expect(dots).toHaveLength(365);
    expect(yearDotSummary(dots)).toEqual({ active: 4, total: 365 });
    expect(dots.find((d) => d.date === '2027-01-05')?.active).toBe(true);
    expect(dots.find((d) => d.date === '2027-01-06')?.active).toBe(false);
    expect(dots.find((d) => d.date === '2027-01-07')?.active).toBe(false);
  });

  it('ignora date vuote o malformate senza andare in errore', () => {
    const dots = buildYearDots({
      tasks: [{ date: '', done: true }, { date: '2027-02-31', done: true }],
      sessions: [{ date: '' }],
      diary: [{ date: 'non-data' }],
      withoutDays: ['', 'boh'],
    });
    expect(yearDotSummary(dots)).toEqual({ active: 0, total: 365 });
  });

  it('ignora i giorni di altri anni', () => {
    const dots = buildYearDots({
      tasks: [{ date: '2028-01-01', done: true }],
      sessions: [],
      diary: [],
    });
    expect(yearDotSummary(dots)).toEqual({ active: 0, total: 365 });
  });
});
