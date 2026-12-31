import { describe, expect, it } from 'vitest';
import { parseSchoolQuickAdd } from './schoolQuickAdd';
import type { Subject } from '../db/nuovi-tipi';

const storia: Subject = { id: 's1', name: 'Storia', color: '#a78bfa', createdAt: '2026-09-01T00:00:00.000Z' };

function examDate(input: string, today: Date) {
  const result = parseSchoolQuickAdd(input, [storia], today);
  expect(result.ok).toBe(true);
  if (!result.ok || result.result.kind !== 'exam') throw new Error('Atteso un impegno');
  return result.result.dueDate;
}

describe('Scuola — date in "Aggiungi in fretta"', () => {
  it('"entro il 7 gennaio" mette l\'impegno al 7 gennaio, non oggi', () => {
    expect(examDate('verifica storia entro il 7 gennaio', new Date(2026, 11, 31))).toBe('2027-01-07');
  });

  it('"entro il 7" usa il 7 del mese corrente se non è passato', () => {
    expect(examDate('verifica storia entro il 7', new Date(2026, 11, 1))).toBe('2026-12-07');
  });

  it('"domani" mette l\'impegno al giorno dopo', () => {
    expect(examDate('verifica storia domani', new Date(2026, 11, 31))).toBe('2027-01-01');
  });

  it('"dopodomani" mette l\'impegno due giorni dopo', () => {
    expect(examDate('verifica storia dopodomani', new Date(2026, 11, 31))).toBe('2027-01-02');
  });

  it('"entro il 6" usa il 6 dello stesso mese se non è passato', () => {
    expect(examDate('verifica storia entro il 6', new Date(2026, 11, 1))).toBe('2026-12-06');
  });

  it('una data senza anno già passata nell\'anno corrente passa all\'anno prossimo', () => {
    expect(examDate('verifica storia il 12/1', new Date(2026, 11, 31))).toBe('2027-01-12');
    expect(examDate('verifica storia entro il 7 gennaio', new Date(2027, 0, 8))).toBe('2028-01-07');
  });

  it('riconosce "oggi", "lunedì prossimo" e le date con anno', () => {
    const today = new Date(2026, 11, 31);
    expect(examDate('verifica storia oggi', today)).toBe('2026-12-31');
    expect(examDate('verifica storia lunedì prossimo', today)).toBe('2027-01-04');
    expect(examDate('verifica storia il 12-01-2027', today)).toBe('2027-01-12');
    expect(examDate('verifica storia il 12/1', new Date(2026, 11, 1))).toBe('2027-01-12');
  });

  it('senza data nella frase usa oggi', () => {
    expect(examDate('verifica storia', new Date(2026, 11, 31))).toBe('2026-12-31');
  });
});
