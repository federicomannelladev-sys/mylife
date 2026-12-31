import type { Exam, GradeType, SchoolPeriod, Subject } from '../db/nuovi-tipi';
import { periodForDate } from './stats';
import { toISODate } from './date';

export interface QuickExam {
  kind: 'exam';
  subject: Subject;
  title: string;
  dueDate: string;
  period: SchoolPeriod;
}

export interface QuickGrade {
  kind: 'grade';
  subject: Subject;
  value: number;
  type: GradeType;
  date: string;
  period: SchoolPeriod;
}

export type SchoolQuickResult =
  | { ok: true; result: QuickExam | QuickGrade; message: string }
  | { ok: false; message: string };

function nextOccurrence(day: number, today: Date): string {
  const safeDay = Math.max(1, Math.min(31, day));
  const thisMonth = new Date(today.getFullYear(), today.getMonth(), safeDay);
  // Se il giorno di questo mese esiste ed è almeno oggi, usa questo mese.
  const validThisMonth = thisMonth.getMonth() === today.getMonth() % 12 || thisMonth.getDate() === safeDay;
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (validThisMonth && thisMonth.getTime() >= todayStart.getTime()) return toISODate(thisMonth);
  const next = new Date(today.getFullYear(), today.getMonth() + 1, safeDay);
  return toISODate(next);
}

/** Trova la materia nominata nella frase (confronto senza maiuscole). */
function findSubject(text: string, subjects: Subject[]): Subject | null {
  const lower = text.toLowerCase();
  const sorted = [...subjects].sort((a, b) => b.name.length - a.name.length);
  for (const subject of sorted) {
    if (lower.includes(subject.name.toLowerCase())) return subject;
  }
  return null;
}

function parseType(text: string): GradeType {
  const lower = text.toLowerCase();
  if (lower.includes('orale') || lower.includes('interrogazione')) return 'orale';
  if (lower.includes('verifica')) return 'verifica';
  return 'scritto';
}

/**
 * "Aggiungi in fretta" della Scuola.
 * Capisce:
 * - "Chimica 8" / "Chimica 8,5 orale" / "verifica chimica 7" → voto
 * - "verifica chimica entro il 6" / "interrogazione storia entro il 12" → verifica in programma
 */
export function parseSchoolQuickAdd(input: string, subjects: Subject[], today: Date = new Date()): SchoolQuickResult {
  const text = input.trim();
  if (!text) return { ok: false, message: 'Scrivi una frase, per esempio «Chimica 8» o «verifica storia entro il 6».' };
  if (subjects.length === 0) return { ok: false, message: 'Aggiungi prima una materia.' };

  const subject = findSubject(text, subjects);
  const dueMatch = /\bentro\s+(?:il\s+)?(\d{1,2})\b/i.exec(text);
  const examWord = /\b(verifica|interrogazione|compito|orale)\b/i.exec(text);

  if (dueMatch || (examWord && !/\d+(?:[.,]\d+)?\s*$/.test(text) && /\bentro\b/i.test(text))) {
    if (!subject) return { ok: false, message: 'Materia non trovata: scrivi il nome di una materia che hai già aggiunto.' };
    const day = dueMatch ? Number(dueMatch[1]) : today.getDate();
    if (!dueMatch || !Number.isFinite(day) || day < 1 || day > 31) {
      return { ok: false, message: 'Indica il giorno, per esempio «entro il 6».' };
    }
    const dueDate = nextOccurrence(day, today);
    const word = examWord?.[1]?.toLowerCase();
    const title = word === 'compito' ? 'Compito' : word === 'interrogazione' || word === 'orale' ? 'Interrogazione' : 'Verifica';
    const message = `${title} di ${subject.name} aggiunta: ${dueDate.slice(8, 10)}/${dueDate.slice(5, 7)}.`;
    return {
      ok: true,
      result: { kind: 'exam', subject, title, dueDate, period: periodForDate(dueDate) },
      message,
    };
  }

  // Voto: numero 0-10 (con virgola o punto), eventuale tipo.
  const gradeMatch = /\b(\d{1,2}(?:[.,]\d{1,2})?)\b/.exec(text.replace(/\b(?:il|del|di)\s+\d{1,2}\b/gi, ' '));
  if (subject && gradeMatch) {
    const value = Number(gradeMatch[1]!.replace(',', '.'));
    if (Number.isFinite(value) && value >= 0 && value <= 10) {
      const date = toISODate(today);
      const type = parseType(text);
      const formatted = value.toFixed(2).replace('.', ',');
      return {
        ok: true,
        result: { kind: 'grade', subject, value, type, date, period: periodForDate(date) },
        message: `Voto ${formatted} (${type}) aggiunto a ${subject.name}.`,
      };
    }
    return { ok: false, message: 'Il voto deve essere tra 0 e 10.' };
  }

  if (!subject) return { ok: false, message: 'Materia non trovata: scrivi il nome di una materia che hai già aggiunto.' };
  return { ok: false, message: 'Non ho capito: scrivi «Chimica 8» oppure «verifica Chimica entro il 6».' };
}

/** Converte il risultato della frase in un record pronto per il database. */
export function quickResultToGrade(item: QuickGrade, id: string): import('../db/nuovi-tipi').Grade {
  return {
    id,
    subjectId: item.subject.id,
    value: item.value,
    type: item.type,
    period: item.period,
    date: item.date,
    createdAt: new Date().toISOString(),
  };
}

export function quickResultToExam(item: QuickExam, id: string): Exam {
  return {
    id,
    subjectId: item.subject.id,
    title: item.title,
    period: item.period,
    dueDate: item.dueDate,
    createdAt: new Date().toISOString(),
  };
}
