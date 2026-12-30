import { describe, expect, it } from 'vitest';
import { toISODate } from './date';
import { dailyPhrase, type DailyPhraseSource } from './dailyPhrase';

function base(now: Date, extra: Partial<DailyPhraseSource> = {}): DailyPhraseSource {
  return {
    now,
    todayTasks: [],
    sessions: [],
    exams: [],
    subjects: [],
    plans: [],
    yearGoals: [],
    diary: [],
    withoutCounters: [],
    ...extra,
  };
}

function daysAgo(now: Date, days: number): string {
  return toISODate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - days));
}

describe('dailyPhrase', () => {
  it('senza dati parla del giorno dell’anno e cambia ogni giorno', () => {
    const today = new Date(2027, 0, 5, 10);
    const phrase = dailyPhrase(base(today));
    expect(phrase).toBe('Giorno 5 del 2027: 360 giorni ancora davanti.');
    expect(dailyPhrase(base(today))).toBe(phrase);
    expect(dailyPhrase(base(new Date(2027, 0, 6, 10)))).not.toBe(phrase);
  });

  it('mette davanti la verifica di domani con il nome della materia', () => {
    const now = new Date(2026, 11, 30, 9);
    const phrase = dailyPhrase(
      base(now, {
        subjects: [{ id: 's1', name: 'Matematica' }],
        exams: [{ title: 'Verifica di matematica', subjectId: 's1', dueDate: '2026-12-31' }],
        todayTasks: [{ title: 'Studiare', done: false }],
      }),
    );
    expect(phrase).toBe('Verifica di matematica è domani: oggi un ripasso.');
  });

  it('cita la scadenza di un progetto', () => {
    const now = new Date(2026, 11, 30, 9);
    const phrase = dailyPhrase(
      base(now, { plans: [{ title: 'Portfolio', dueDate: '2027-01-02' }] }),
    );
    expect(phrase).toBe('Portfolio scade tra 3 giorni: controlla a che punto sei.');
  });

  it('racconta la serie di allenamento', () => {
    const now = new Date(2027, 2, 10, 18);
    const phrase = dailyPhrase(
      base(now, {
        sessions: [
          { date: daysAgo(now, 2) },
          { date: daysAgo(now, 1) },
          { date: daysAgo(now, 0) },
        ],
      }),
    );
    expect(phrase).toBe('Allenamento di oggi fatto. Serie: 3 giorni di fila.');
  });

  it('racconta il contatore di Giorni senza', () => {
    const now = new Date(2027, 2, 10, 18);
    const phrase = dailyPhrase(
      base(now, {
        withoutCounters: [
          {
            id: 'c1',
            name: 'Zuccheri',
            days: [daysAgo(now, 1), daysAgo(now, 0)],
            createdAt: now.toISOString(),
          },
        ],
      }),
    );
    expect(phrase).toBe('Zuccheri: 2 giorni di fila, anche oggi.');
  });

  it('usa i task di oggi', () => {
    const now = new Date(2027, 2, 10, 18);
    const phrase = dailyPhrase(
      base(now, {
        todayTasks: [
          { title: 'Uno', done: true },
          { title: 'Due', done: false },
          { title: 'Tre', done: false },
        ],
      }),
    );
    expect(phrase).toBe('1 di 3 task fatti oggi: ne restano 2.');
  });

  it('usa l’obiettivo annuale con i numeri reali', () => {
    const now = new Date(2027, 0, 5, 10);
    const phrase = dailyPhrase(
      base(now, {
        yearGoals: [
          {
            kind: 'annual',
            title: '24 libri letti',
            current: 3,
            target: 24,
            unit: 'libri',
            done: false,
          },
        ],
      }),
    );
    expect(phrase).toBe("Obiettivo dell'anno: 24 libri letti — 3 su 24 libri.");
  });

  it('non va in errore con date vuote o malformate in verifiche, progetti, allenamenti e diario', () => {
    const now = new Date(2027, 0, 5, 10);
    const phrase = dailyPhrase(
      base(now, {
        subjects: [{ id: 's1', name: 'Matematica' }],
        exams: [
          { title: 'Verifica vuota', subjectId: 's1', dueDate: '' },
          { title: 'Verifica rotta', subjectId: 's1', dueDate: '2027-02-31' },
        ],
        plans: [
          { title: 'Senza data' },
          { title: 'Data vuota', dueDate: '' },
          { title: 'Data storta', dueDate: 'domani' },
        ],
        sessions: [{ date: '' }, { date: 'non-data' }],
        diary: [{ date: '', mood: 3 }, { date: '2027-13-99', mood: 4 }],
        withoutCounters: [
          { id: 'c1', name: 'Zuccheri', days: ['', 'non-data'], createdAt: now.toISOString() },
        ],
        todayTasks: [{ title: 'Uno', done: false }],
      }),
    );
    expect(typeof phrase).toBe('string');
    expect(phrase.length).toBeGreaterThan(0);
    expect(`${phrase}`).not.toContain('non-data');
  });
});
