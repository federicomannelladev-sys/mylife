import type { ISODate } from '../db/types';
import { getIsoWeekday, parseISODateSafe, toISODate } from './date';

/** Risultato della lettura di una frase scritta in libertà. */
export interface QuickParseResult {
  /** Testo dell'attività, senza le parole di giorno e ora. */
  title: string;
  /** Data ISO (YYYY-MM-DD) del giorno capito (oggi se non c'è un giorno). */
  date: ISODate;
  /** Orario HH:MM se la frase contiene un'ora. */
  time?: string;
  /** True se la frase indica un giorno (oggi, domani, un giorno della settimana…). */
  hasDate: boolean;
  /** True se la frase indica un'ora. */
  hasTime: boolean;
}

const WEEKDAY_END = '(?![a-zàáèéìíòóùú])';

const WEEKDAYS: { pattern: RegExp; iso: number }[] = [
  { pattern: new RegExp(`\\bluned[iì]${WEEKDAY_END}`, 'i'), iso: 1 },
  { pattern: new RegExp(`\\bmarted[iì]${WEEKDAY_END}`, 'i'), iso: 2 },
  { pattern: new RegExp(`\\bmercoled[iì]${WEEKDAY_END}`, 'i'), iso: 3 },
  { pattern: new RegExp(`\\bgioved[iì]${WEEKDAY_END}`, 'i'), iso: 4 },
  { pattern: new RegExp(`\\bvenerd[iì]${WEEKDAY_END}`, 'i'), iso: 5 },
  { pattern: /\bsabato\b/i, iso: 6 },
  { pattern: /\bdomenica\b/i, iso: 7 },
];

interface Span {
  start: number;
  end: number;
}

function addDays(base: Date, days: number): Date {
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
}

function parseTime(text: string): { time?: string; span?: Span } {
  // "alle 20", "alle 20:30", "ore 9", "all'una" non serve: solo numeri.
  const withPreposition = /\b(?:alle|ore|all['’])\s*(\d{1,2})(?:[:.](\d{2}))?\b/i.exec(text);
  if (withPreposition) {
    const hours = Number(withPreposition[1]);
    const minutes = withPreposition[2] ? Number(withPreposition[2]) : 0;
    if (hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59) {
      return {
        time: `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`,
        span: { start: withPreposition.index, end: withPreposition.index + withPreposition[0].length },
      };
    }
  }
  // Solo "20:30" o "20.30".
  const bare = /\b(\d{1,2})[:.](\d{2})\b/.exec(text);
  if (bare) {
    const hours = Number(bare[1]);
    const minutes = Number(bare[2]);
    if (hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59) {
      return {
        time: `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`,
        span: { start: bare.index, end: bare.index + bare[0].length },
      };
    }
  }
  return {};
}

function parseDay(text: string, today: Date): { date: ISODate; hasDate: boolean; span?: Span } {
  const relative: { pattern: RegExp; offset: number }[] = [
    { pattern: /\bdopodomani\b/i, offset: 2 },
    { pattern: /\bdomani\b/i, offset: 1 },
    { pattern: /\boggi\b/i, offset: 0 },
    { pattern: /\bstasera\b/i, offset: 0 },
  ];
  for (const item of relative) {
    const match = item.pattern.exec(text);
    if (match) {
      return {
        date: toISODate(addDays(today, item.offset)),
        hasDate: true,
        span: { start: match.index, end: match.index + match[0].length },
      };
    }
  }
  const todayIso = getIsoWeekday(today);
  for (const weekday of WEEKDAYS) {
    const match = weekday.pattern.exec(text);
    if (match) {
      const ahead = (weekday.iso - todayIso + 7) % 7;
      return {
        date: toISODate(addDays(today, ahead)),
        hasDate: true,
        span: { start: match.index, end: match.index + match[0].length },
      };
    }
  }
  return { date: toISODate(today), hasDate: false };
}

/** Toglie dal testo i pezzi già letti (giorno e ora) e pulisce gli spazi. */
function cleanTitle(text: string, spans: Span[]): string {
  let result = text;
  for (const span of [...spans].sort((a, b) => b.start - a.start)) {
    result = `${result.slice(0, span.start)} ${result.slice(span.end)}`;
  }
  return result
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/^[\s,.;:!?-]+|[\s,.;:!?-]+$/g, '')
    .trim();
}

/**
 * Legge una frase in italiano e ricava titolo, giorno e ora.
 * Capisce: oggi, domani, dopodomani, stasera, i giorni della settimana,
 * "alle 20", "alle 20:30", "ore 9". Se manca l'ora, `time` resta vuoto.
 */
export function parseQuickAdd(input: string, today: Date = new Date()): QuickParseResult {
  const text = input.trim();
  const spans: Span[] = [];

  const timeResult = parseTime(text);
  if (timeResult.span) spans.push(timeResult.span);

  const dayResult = parseDay(text, today);
  if (dayResult.span) spans.push(dayResult.span);

  const cleaned = cleanTitle(text, spans);
  return {
    title: cleaned || text,
    date: dayResult.date,
    time: timeResult.time,
    hasDate: dayResult.hasDate,
    hasTime: Boolean(timeResult.time),
  };
}

/** Etichetta breve del giorno capito: "oggi", "domani" oppure "lunedì 4 gen". */
export function quickDayLabel(date: ISODate, today: Date = new Date()): string {
  const todayIso = toISODate(today);
  const tomorrowIso = toISODate(addDays(today, 1));
  if (date === todayIso) return 'oggi';
  if (date === tomorrowIso) return 'domani';
  const parsed = parseISODateSafe(date);
  if (!parsed) return '';
  const formatted = new Intl.DateTimeFormat('it-IT', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  })
    .format(parsed)
    .replace('.', '');
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

/** Frase di conferma mostrata dopo l'aggiunta. */
export function quickAddMessage(result: QuickParseResult, today: Date = new Date()): string {
  const day = quickDayLabel(result.date, today);
  if (!day) return `Aggiunto: ${result.title}`;
  const when = result.time ? `${day} alle ${result.time}` : `${day}, senza ora`;
  return `Aggiunto: ${result.title} · ${when}`;
}
