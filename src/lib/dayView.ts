import type { ISODate } from '../db/types';
import type { Exam, Plan, Subject } from '../db/nuovi-tipi';
import { formatLongDate, isValidISODate, parseISODateSafe, toISODate } from './date';

/** Sposta una data ISO di `days` giorni (anche negativi). Se la data non è valida la lascia com'è. */
export function shiftISODate(date: ISODate, days: number): ISODate {
  const base = parseISODateSafe(date);
  if (!base) return date;
  return toISODate(new Date(base.getFullYear(), base.getMonth(), base.getDate() + days));
}

/** Striscia di giorni intorno a quello scelto (es. 3 prima e 3 dopo). */
export function dayStrip(selected: ISODate, radius = 3): ISODate[] {
  return Array.from({ length: radius * 2 + 1 }, (_, i) => shiftISODate(selected, i - radius));
}

/** Etichetta breve del giorno: "OGGI", "DOMANI", "IERI" o il nome del giorno. */
export function dayRelationLabel(date: ISODate, today: ISODate): string {
  if (!isValidISODate(date)) return '';
  if (date === today) return 'OGGI';
  if (date === shiftISODate(today, 1)) return 'DOMANI';
  if (date === shiftISODate(today, -1)) return 'IERI';
  const parsed = parseISODateSafe(date);
  if (!parsed) return '';
  return formatLongDate(parsed).split(' ')[0]!.toUpperCase();
}

/** Impegno di un giorno che arriva da un'altra sezione (verifica o scadenza progetto). */
export interface DayCommitment {
  id: string;
  kind: 'exam' | 'plan';
  title: string;
  label: string;
}

export interface DayCommitmentSource {
  exams: Pick<Exam, 'id' | 'title' | 'subjectId' | 'dueDate'>[];
  subjects: Pick<Subject, 'id' | 'name'>[];
  plans: Pick<Plan, 'id' | 'title' | 'dueDate'>[];
}

/** Verifiche e scadenze progetto previste per un giorno. */
export function commitmentsForDay(source: DayCommitmentSource, date: ISODate): DayCommitment[] {
  const subjectName = (id: string) => source.subjects.find((s) => s.id === id)?.name;
  const items: DayCommitment[] = [];
  if (!isValidISODate(date)) return items;
  for (const exam of source.exams) {
    if (!isValidISODate(exam.dueDate) || exam.dueDate !== date) continue;
    const subject = subjectName(exam.subjectId);
    items.push({
      id: `exam-${exam.id}`,
      kind: 'exam',
      title: exam.title,
      label: subject ? `Verifica · ${subject}` : 'Verifica',
    });
  }
  for (const plan of source.plans) {
    if (!isValidISODate(plan.dueDate) || plan.dueDate !== date) continue;
    items.push({
      id: `plan-${plan.id}`,
      kind: 'plan',
      title: plan.title,
      label: 'Scadenza progetto',
    });
  }
  return items;
}
