import { describe, expect, it } from 'vitest';
import { commitmentsForDay, dayRelationLabel, dayStrip, shiftISODate } from './dayView';

describe('dayView', () => {
  it('sposta le date di giorno in giorno, anche a cavallo di mese', () => {
    expect(shiftISODate('2026-12-30', 1)).toBe('2026-12-31');
    expect(shiftISODate('2026-12-31', 1)).toBe('2027-01-01');
    expect(shiftISODate('2027-01-01', -1)).toBe('2026-12-31');
  });

  it('costruisce una striscia di 7 giorni intorno a quello scelto', () => {
    expect(dayStrip('2026-12-30')).toEqual([
      '2026-12-27',
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
    ]);
  });

  it('etichetta oggi, domani, ieri e gli altri giorni', () => {
    expect(dayRelationLabel('2026-12-30', '2026-12-30')).toBe('OGGI');
    expect(dayRelationLabel('2026-12-31', '2026-12-30')).toBe('DOMANI');
    expect(dayRelationLabel('2026-12-29', '2026-12-30')).toBe('IERI');
    expect(dayRelationLabel('2027-01-02', '2026-12-30')).toBe('SABATO');
  });

  it('non va in errore con date vuote o malformate', () => {
    expect(shiftISODate('', 1)).toBe('');
    expect(shiftISODate('non-data', -1)).toBe('non-data');
    expect(dayRelationLabel('', '2026-12-30')).toBe('');
    expect(dayRelationLabel('2026-02-31', '2026-12-30')).toBe('');
    expect(
      commitmentsForDay(
        {
          subjects: [{ id: 's1', name: 'Matematica' }],
          exams: [
            { id: 'e1', title: 'Vuota', subjectId: 's1', dueDate: '' },
            { id: 'e2', title: 'Rotta', subjectId: 's1', dueDate: '2027-02-31' },
          ],
          plans: [
            { id: 'p1', title: 'Senza data' },
            { id: 'p2', title: 'Vuota', dueDate: '' },
            { id: 'p3', title: 'Rotta', dueDate: 'domani' },
          ],
        },
        '2027-01-08',
      ),
    ).toEqual([]);
    expect(commitmentsForDay({ exams: [], subjects: [], plans: [] }, '')).toEqual([]);
  });

  it('trova verifiche e scadenze progetto del giorno scelto', () => {
    const items = commitmentsForDay(
      {
        subjects: [{ id: 's1', name: 'Matematica' }],
        exams: [
          { id: 'e1', title: 'Verifica', subjectId: 's1', dueDate: '2027-01-08' },
          { id: 'e2', title: 'Interrogazione', subjectId: 's1', dueDate: '2027-01-09' },
        ],
        plans: [
          { id: 'p1', title: 'Portfolio', dueDate: '2027-01-08' },
          { id: 'p2', title: 'Senza data' },
        ],
      },
      '2027-01-08',
    );
    expect(items).toEqual([
      { id: 'exam-e1', kind: 'exam', title: 'Verifica', label: 'Verifica · Matematica' },
      { id: 'plan-p1', kind: 'plan', title: 'Portfolio', label: 'Scadenza progetto' },
    ]);
  });
});
