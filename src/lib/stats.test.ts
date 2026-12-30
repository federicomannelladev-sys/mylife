import { describe, expect, it } from 'vitest';
import {
  activityByDay,
  activityGrid,
  activityLevel,
  countdownLabel,
  dayPercent,
  daysUntil,
  formatMedia,
  generalAverage,
  periodForDate,
  periodAverages,
  periodOfExam,
  periodOfGrade,
  subjectAverages,
  upcomingExams,
  workoutStreak,
} from './stats';
import type { Exam, Grade, TrainingSession } from '../db/nuovi-tipi';

const now = new Date().toISOString();

describe('medie scuola', () => {
  const grades: Grade[] = [
    { id: 'g1', subjectId: 's1', value: 8, type: 'scritto', period: 'pentamestre', date: '2027-01-10', createdAt: now },
    { id: 'g2', subjectId: 's1', value: 7, type: 'orale', period: 'pentamestre', date: '2027-01-12', createdAt: now },
    { id: 'g3', subjectId: 's2', value: 9, type: 'verifica', period: 'pentamestre', date: '2027-01-11', createdAt: now },
  ];

  it('calcola la media per materia senza pesi', () => {
    const map = subjectAverages(grades);
    expect(map.get('s1')).toBeCloseTo(7.5);
    expect(map.get('s2')).toBe(9);
  });

  it('calcola la media generale come media di tutti i voti', () => {
    expect(generalAverage(grades)).toBeCloseTo(8);
    expect(generalAverage([])).toBeNull();
  });

  it('formatta con la virgola', () => {
    expect(formatMedia(7.44)).toBe('7,44');
    expect(formatMedia(7.4)).toBe('7,40');
    expect(formatMedia(null)).toBe('—');
  });
});

describe('periodi scuola', () => {
  const now = new Date().toISOString();
  const mk = (id: string, value: number, date: string, period?: 'trimestre' | 'pentamestre') =>
    ({ id, subjectId: 's1', value, type: 'scritto', date, createdAt: now, period }) as Grade;

  it('assegna il periodo dalla data: set-dic trimestre, gen in poi pentamestre', () => {
    expect(periodForDate('2026-09-15')).toBe('trimestre');
    expect(periodForDate('2026-12-31')).toBe('trimestre');
    expect(periodForDate('2027-01-01')).toBe('pentamestre');
    expect(periodForDate('2027-05-20')).toBe('pentamestre');
  });

  it('usa il periodo salvato e per i dati vecchi ricade sulla data', () => {
    const legacy = mk('g0', 7, '2026-11-10');
    expect(legacy.period).toBeUndefined();
    expect(periodOfGrade(legacy)).toBe('trimestre');
    expect(periodOfGrade(mk('g1', 8, '2026-11-10', 'pentamestre'))).toBe('pentamestre');
    expect(periodOfExam({ dueDate: '2027-02-01' })).toBe('pentamestre');
  });

  it('calcola la media di ogni periodo', () => {
    const grades: Grade[] = [
      mk('g1', 8, '2026-10-01', 'trimestre'),
      mk('g2', 6, '2026-11-01', 'trimestre'),
      mk('g3', 9, '2027-02-01', 'pentamestre'),
      mk('g4', 7, '2026-12-01'), // vecchio senza periodo: trimestre
    ];
    const avgs = periodAverages(grades);
    expect(avgs.trimestre).toBeCloseTo(7);
    expect(avgs.pentamestre).toBe(9);
    expect(periodAverages([])).toEqual({ trimestre: null, pentamestre: null });
  });
});

describe('conto alla rovescia', () => {
  const today = new Date(2027, 0, 10);

  it('conta i giorni', () => {
    expect(countdownLabel('2027-01-10', today)).toBe('oggi');
    expect(countdownLabel('2027-01-11', today)).toBe('mancano 1 giorno');
    expect(countdownLabel('2027-01-13', today)).toBe('mancano 3 giorni');
    expect(countdownLabel('2027-01-08', today)).toBe('scaduta da 2 giorni');
  });

  it('filtra e ordina le prossime verifiche', () => {
    const exams: Exam[] = [
      { id: 'e1', subjectId: 's1', title: 'A', period: 'pentamestre', dueDate: '2027-01-08', createdAt: now },
      { id: 'e2', subjectId: 's1', title: 'B', period: 'pentamestre', dueDate: '2027-01-15', createdAt: now },
      { id: 'e3', subjectId: 's1', title: 'C', period: 'pentamestre', dueDate: '2027-01-12', createdAt: now },
    ];
    expect(upcomingExams(exams, today).map((e) => e.id)).toEqual(['e3', 'e2']);
  });

  it('tratta date vuote o malformate come nessuna data, senza errori', () => {
    expect(daysUntil('', today)).toBeNull();
    expect(daysUntil('non-data', today)).toBeNull();
    expect(daysUntil(undefined, today)).toBeNull();
    expect(countdownLabel('', today)).toBe('senza data');
    expect(countdownLabel('2027-02-31', today)).toBe('senza data');
    const exams: Exam[] = [
      { id: 'ok', subjectId: 's1', title: 'Ok', period: 'pentamestre', dueDate: '2027-01-15', createdAt: now },
      { id: 'vuota', subjectId: 's1', title: 'Vuota', period: 'pentamestre', dueDate: '', createdAt: now },
      { id: 'rotta', subjectId: 's1', title: 'Rotta', period: 'pentamestre', dueDate: '12/01/2027', createdAt: now },
    ];
    expect(upcomingExams(exams, today).map((e) => e.id)).toEqual(['ok']);
  });
});

describe('fitness', () => {
  const mk = (date: string): TrainingSession => ({ id: date, date, kind: 'Palestra', durationMin: 60, createdAt: now });

  it('conta i giorni di fila fino a oggi', () => {
    const today = new Date(2027, 0, 10);
    expect(workoutStreak([mk('2027-01-10'), mk('2027-01-09'), mk('2027-01-08')], today)).toBe(3);
  });

  it('parte da ieri se oggi non è ancora allenato', () => {
    const today = new Date(2027, 0, 10);
    expect(workoutStreak([mk('2027-01-09'), mk('2027-01-08')], today)).toBe(2);
    expect(workoutStreak([], today)).toBe(0);
  });
});

describe('attività giornaliera', () => {
  it('somma task completati, voti, allenamenti, diario e passi di obiettivi/progetti', () => {
    const map = activityByDay({
      tasks: [
        { date: '2027-01-10', done: true },
        { date: '2027-01-10', done: false },
      ],
      grades: [{ date: '2027-01-10' }],
      sessions: [{ date: '2027-01-11' }],
      diary: [{ date: '2027-01-10' }],
      targets: [{ createdAt: '2027-01-10T10:00:00', updatedAt: '2027-01-10T10:00:00' }],
      plans: [{ createdAt: '2027-01-10T10:00:00', updatedAt: '2027-01-11T10:00:00' }],
    });
    expect(map.get('2027-01-10')).toBe(4);
    expect(map.get('2027-01-11')).toBe(2);
  });

  it('assegna i livelli di intensità', () => {
    expect(activityLevel(0)).toBe(0);
    expect(activityLevel(1)).toBe(1);
    expect(activityLevel(3)).toBe(2);
    expect(activityLevel(6)).toBe(3);
    expect(activityLevel(9)).toBe(4);
  });

  it('costruisce settimane da lunedì a domenica e conta giorni attivi e serie', () => {
    const today = new Date(2027, 0, 13); // mercoledì
    const byDay = new Map([
      ['2027-01-11', 2],
      ['2027-01-12', 1],
      ['2027-01-13', 5],
      ['2026-12-20', 1],
    ]);
    const grid = activityGrid(byDay, today, 6);
    expect(grid.weeks[0]!.days[0]!.date <= '2026-07-20').toBe(true);
    const last = grid.weeks[grid.weeks.length - 1]!;
    expect(last.days[0]!.date).toBe('2027-01-11');
    expect(last.days[2]!.value).toBe(5);
    expect(last.days[3]!.future).toBe(true);
    expect(grid.activeDays).toBe(4);
    expect(grid.longestStreak).toBe(3);
    expect(grid.totalActions).toBe(9);
  });
});

describe('giornata', () => {
  it('calcola la percentuale dei task', () => {
    expect(dayPercent([])).toBe(0);
    expect(dayPercent([{ done: true }, { done: false }])).toBe(50);
    expect(dayPercent([{ done: true }])).toBe(100);
  });
});
