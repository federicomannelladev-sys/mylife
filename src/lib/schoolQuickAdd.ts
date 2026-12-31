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

const MONTHS: Record<string, number> = {
  gennaio: 0,
  febbraio: 1,
  marzo: 2,
  aprile: 3,
  maggio: 4,
  giugno: 5,
  luglio: 6,
  agosto: 7,
  settembre: 8,
  ottobre: 9,
  novembre: 10,
  dicembre: 11,
};

const WEEKDAYS: Record<string, number> = {
  lunedi: 0,
  martedi: 1,
  mercoledi: 2,
  giovedi: 3,
  venerdi: 4,
  sabato: 5,
  domenica: 6,
};

function makeDate(year: number, month: number, day: number): Date | null {
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) return null;
  const date = new Date(year, month, day);
  if (date.getFullYear() !== year || date.getMonth() !== month || date.getDate() !== day) return null;
  return date;
}

/** Prossima occorrenza del giorno del mese: questo mese se non è passato, altrimenti uno dei mesi successivi. */
function nextOccurrence(day: number, today: Date): string | null {
  if (!Number.isFinite(day) || day < 1 || day > 31) return null;
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  for (let offset = 0; offset < 12; offset += 1) {
    const candidate = makeDate(today.getFullYear(), today.getMonth() + offset, day);
    if (candidate && candidate.getTime() >= todayStart.getTime()) return toISODate(candidate);
  }
  return null;
}

/** Anno corrente se la data non è passata, altrimenti l'anno prossimo. */
function resolveYear(day: number, month: number, today: Date): string | null {
  if (!Number.isFinite(day) || !Number.isFinite(month) || month < 0 || month > 11) return null;
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const thisYear = makeDate(today.getFullYear(), month, day);
  if (thisYear && thisYear.getTime() >= todayStart.getTime()) return toISODate(thisYear);
  const nextYear = makeDate(today.getFullYear() + 1, month, day);
  return nextYear ? toISODate(nextYear) : null;
}

/**
 * Legge la data di scadenza dalla frase. Restituisce null se la frase non contiene una data.
 * Capisce: «7 gennaio», «entro il 7», «domani», «dopodomani», «oggi», «lunedì prossimo»,
 * «il 12/1», «il 12-01-2027».
 */
function parseDueDate(text: string, today: Date): string | null {
  const lower = text.toLowerCase();
  const normalized = lower.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  // Data completa: 12/01/2027, 12-01-2027, 12.01.2027.
  const full = /\b(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})\b/.exec(lower);
  if (full) {
    const rawYear = Number(full[3]!);
    const year = full[3]!.length === 2 ? 2000 + rawYear : rawYear;
    const date = makeDate(year, Number(full[2]!) - 1, Number(full[1]!));
    return date ? toISODate(date) : null;
  }

  // Giorno e mese numerici senza anno: 12/1, 12-1.
  const short = /\b(\d{1,2})[\/-](\d{1,2})\b/.exec(lower);
  if (short) {
    return resolveYear(Number(short[1]!), Number(short[2]!) - 1, today);
  }

  // Giorno con mese scritto: 7 gennaio.
  const monthMatch = /\b(\d{1,2})\s+(gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)\b/.exec(lower);
  if (monthMatch) {
    return resolveYear(Number(monthMatch[1]), MONTHS[monthMatch[2]!]!, today);
  }

  // Parole relative.
  if (/\bdopodomani\b/.test(normalized)) {
    return toISODate(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 2));
  }
  if (/\bdomani\b/.test(normalized)) {
    return toISODate(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1));
  }
  if (/\boggi\b/.test(normalized)) {
    return toISODate(today);
  }

  // Giorno della settimana prossimo: lunedì prossimo, ecc.
  const weekdayMatch = /\b(lunedi|martedi|mercoledi|giovedi|venerdi|sabato|domenica)\s+prossim[oa]\b/.exec(normalized);
  if (weekdayMatch) {
    const current = (today.getDay() + 6) % 7;
    const delta = (WEEKDAYS[weekdayMatch[1]!]! - current + 7) % 7 || 7;
    return toISODate(new Date(today.getFullYear(), today.getMonth(), today.getDate() + delta));
  }

  // Solo giorno del mese: «entro il 7», «il 7».
  const dayMatch = /\bentro\s+(?:il\s+)?(\d{1,2})\b/.exec(lower) ?? /\bil\s+(\d{1,2})\b/.exec(lower);
  if (dayMatch) {
    return nextOccurrence(Number(dayMatch[1]), today);
  }

  return null;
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
  const parsedDate = parseDueDate(text, today);
  const examWord = /\b(verifica|interrogazione|compito|orale)\b/i.exec(text);
  const trailingNumber = /\d+(?:[.,]\d+)?\s*$/.test(text);
  const isExam =
    Boolean(examWord) &&
    (parsedDate !== null ||
      /\bentro\b/i.test(text) ||
      (!trailingNumber && examWord![1]!.toLowerCase() !== 'orale'));

  if (isExam) {
    if (!subject) return { ok: false, message: 'Materia non trovata: scrivi il nome di una materia che hai già aggiunto.' };
    const dueDate = parsedDate ?? toISODate(today);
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
