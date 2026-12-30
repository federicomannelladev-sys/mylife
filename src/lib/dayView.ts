import type { ISODate } from '../db/types';
import type { Exam, Plan, Subject } from '../db/nuovi-tipi';
import { formatLongDate, parseISODate, toISODate } from './date';

/** Sposta una data ISO di `days` giorni (anche negativi). */
export function shiftISODate(date: ISODate, days: number): ISODate {
  const base = parseISODate(date);
  return toISODate(new Date(base.getFullYear(), base.getMonth(), base.getDate() + days));
}

/** Striscia di giorni intorno a quello scelto (es. 3 prima e 3 dopo). */
export function dayStrip(selected: ISODate, radius = 3): ISODate[] {
  return Array.from({ length: radius * 2 + 1 }, (_, i) => shiftISODate(selected, i - radius));
}

/** Etichetta breve del giorno: "OGGI", "DOMANI", "IERI" o il nome del giorno. */
export function dayRelationLabel(date: ISODate, today: ISODate): string {
  if (date === today) return 'OGGI';
  if (date === shiftISODate(today, 1)) return 'DOMANI';
  if (date === shiftISODate(today, -1)) return 'IERI';
  return formatLongDate(parseISODate(date)).split(' ')[0]!.toUpperCase();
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
  for (const exam of source.exams) {
    if (exam.dueDate !== date) continue;
    const subject = subjectName(exam.subjectId);
    items.push({
      id: `exam-${exam.id}`,
      kind: 'exam',
      title: exam.title,
      label: subject ? `Verifica · ${subject}` : 'Verifica',
    });
  }
  for (const plan of source.plans) {
    if (plan.dueDate !== date) continue;
    items.push({
      id: `plan-${plan.id}`,
      kind: 'plan',
      title: plan.title,
      label: 'Scadenza progetto',
    });
  }
  return items;
}
