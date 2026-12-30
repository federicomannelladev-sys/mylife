import type { DiaryEntry, DayTask, Exam, Plan, Subject, TrainingSession } from '../db/nuovi-tipi';
import { MONTH_NAMES, type YearGoal } from '../db/obiettivi-2027';
import { daysUntil, MOOD_LABELS, workoutStreak } from './stats';
import { withoutStreak, type WithoutCounter } from './withoutDays';
import { isValidISODate, toISODate } from './date';

/** Dati locali usati per scegliere la frase del giorno. */
export interface DailyPhraseSource {
  now: Date;
  /** Task di oggi. */
  todayTasks: Pick<DayTask, 'title' | 'done'>[];
  sessions: Pick<TrainingSession, 'date'>[];
  exams: Pick<Exam, 'title' | 'subjectId' | 'dueDate'>[];
  subjects: Pick<Subject, 'id' | 'name'>[];
  plans: Pick<Plan, 'title' | 'dueDate'>[];
  yearGoals: Pick<YearGoal, 'kind' | 'title' | 'current' | 'target' | 'unit' | 'done' | 'month' | 'checkbox'>[];
  diary: Pick<DiaryEntry, 'date' | 'mood'>[];
  withoutCounters: WithoutCounter[];
}

function plural(count: number, one: string, many: string): string {
  return count === 1 ? one : many;
}

function dayOfYear(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 1);
  const today = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.floor((today.getTime() - start.getTime()) / 86400000) + 1;
}

function daysLeftInYear(date: Date): number {
  const end = new Date(date.getFullYear(), 11, 31);
  const today = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.round((end.getTime() - today.getTime()) / 86400000);
}

function shortTitle(text: string, max = 56): string {
  const clean = text.split(' — ')[0]!.trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 20 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

function whenLabel(days: number): string {
  if (days === 0) return 'oggi';
  if (days === 1) return 'domani';
  return `tra ${days} giorni`;
}

function examName(exam: Pick<Exam, 'title' | 'subjectId'>, subject?: string): string {
  const title = exam.title.trim();
  if (!subject) return title;
  if (!title) return subject;
  if (title.toLowerCase().includes(subject.toLowerCase())) return title;
  return `${title} (${subject})`;
}

interface Candidate {
  text: string;
  urgent?: boolean;
}

/**
 * Sceglie la frase del giorno dai dati reali: scadenze vicine, serie di
 * allenamento, "Giorni senza", task di oggi, obiettivi 2027 e diario.
 * Se non c'è nulla di specifico usa il giorno dell'anno. È stabile nello
 * stesso giorno e cambia quando cambiano i dati o il giorno.
 */
export function dailyPhrase(source: DailyPhraseSource): string {
  const { now } = source;
  const today = toISODate(now);
  const doy = dayOfYear(now);
  const candidates: Candidate[] = [];

  // 1. Scadenze vicine (verifiche e progetti) entro 7 giorni.
  const deadlines: { days: number; text: string }[] = [];
  for (const exam of source.exams) {
    const days = daysUntil(exam.dueDate, now);
    if (days === null || days < 0 || days > 7) continue;
    const subject = source.subjects.find((s) => s.id === exam.subjectId)?.name;
    const name = shortTitle(examName(exam, subject));
    const text =
      days === 0
        ? `${name} è oggi: ultimo ripasso.`
        : days === 1
          ? `${name} è domani: oggi un ripasso.`
          : `${name} tra ${days} giorni: oggi un ripasso.`;
    deadlines.push({ days, text });
  }
  for (const plan of source.plans) {
    const days = daysUntil(plan.dueDate, now);
    if (days === null || days < 0 || days > 7) continue;
    deadlines.push({
      days,
      text: `${shortTitle(plan.title)} scade ${whenLabel(days)}: controlla a che punto sei.`,
    });
  }
  deadlines.sort((a, b) => a.days - b.days);
  if (deadlines[0]) {
    candidates.push({ text: deadlines[0].text, urgent: deadlines[0].days <= 1 });
  }

  // 2. Serie di allenamento.
  const streak = workoutStreak(source.sessions, now);
  if (streak >= 2) {
    const trainedToday = source.sessions.some((s) => s.date === today);
    candidates.push({
      text: trainedToday
        ? `Allenamento di oggi fatto. Serie: ${streak} ${plural(streak, 'giorno', 'giorni')} di fila.`
        : `Serie di allenamento: ${streak} ${plural(streak, 'giorno', 'giorni')} di fila. Oggi tocca.`,
    });
  } else {
    const latest = source.sessions
      .map((s) => s.date)
      .filter(isValidISODate)
      .sort()
      .pop();
    const since = latest ? daysUntil(latest, now) : null;
    const gap = since === null ? null : -since;
    if (gap !== null && gap >= 4 && gap <= 14) {
      candidates.push({
        text: `Ultimo allenamento ${gap} giorni fa: oggi si riparte.`,
      });
    }
  }

  // 3. "Giorni senza": il contatore con la serie più lunga.
  const counters = source.withoutCounters
    .map((counter) => ({ counter, streak: withoutStreak(counter.days, now) }))
    .filter((item) => item.streak >= 2)
    .sort((a, b) => b.streak - a.streak);
  if (counters[0]) {
    const { counter, streak: days } = counters[0];
    const markedToday = counter.days.includes(today);
    const count = `${days} ${plural(days, 'giorno', 'giorni')} di fila`;
    candidates.push({
      text: markedToday
        ? `${counter.name}: ${count}, anche oggi.`
        : `${counter.name}: ${count}. Oggi non l'hai ancora segnato.`,
    });
  }

  // 4. Task di oggi.
  const total = source.todayTasks.length;
  const done = source.todayTasks.filter((t) => t.done).length;
  if (total > 0 && done === total) {
    candidates.push({ text: `Tutti i ${total} task di oggi sono spuntati.` });
  } else if (done > 0) {
    const left = total - done;
    candidates.push({
      text: `${done} di ${total} task fatti oggi: ${left === 1 ? 'ne resta 1' : `ne restano ${left}`}.`,
    });
  } else if (total > 0) {
    const first = source.todayTasks[0]!;
    candidates.push({ text: `Oggi hai ${total} ${plural(total, 'task', 'task')} in programma. Primo: ${shortTitle(first.title, 40)}.` });
  }

  // 5. Obiettivo mensile del mese corrente.
  const monthName = MONTH_NAMES[now.getMonth()];
  const monthly = source.yearGoals.find(
    (g) => g.kind === 'monthly' && g.month === monthName && !g.done,
  );
  if (monthly) {
    candidates.push({ text: `Obiettivo di ${monthName}: ${shortTitle(monthly.title)}.` });
  }

  // 6. Un obiettivo annuale con numero, scelto a rotazione in base al giorno.
  const annual = source.yearGoals.filter(
    (g) => g.kind === 'annual' && !g.done && !g.checkbox && g.target > 0,
  );
  if (annual.length > 0) {
    const goal = annual[doy % annual.length]!;
    const unit = goal.unit ? ` ${goal.unit}` : '';
    candidates.push({
      text: `Obiettivo dell'anno: ${shortTitle(goal.title, 44)} — ${goal.current} su ${goal.target}${unit}.`,
    });
  }

  // 7. Diario.
  const todayDiary = source.diary.find((e) => e.date === today);
  if (todayDiary) {
    candidates.push({ text: `Diario di oggi scritto: ${MOOD_LABELS[todayDiary.mood] ?? 'voce salvata'}.` });
  } else {
    const latest = source.diary
      .map((e) => e.date)
      .filter(isValidISODate)
      .sort()
      .pop();
    const since = latest ? daysUntil(latest, now) : null;
    const gap = since === null ? null : -since;
    if (gap !== null && gap >= 2) {
      candidates.push({ text: `Diario: ultima voce ${gap} giorni fa.` });
    }
  }

  const urgent = candidates.find((c) => c.urgent);
  if (urgent) return urgent.text;
  if (candidates.length > 0) return candidates[doy % candidates.length]!.text;

  const left = daysLeftInYear(now);
  return `Giorno ${doy} del ${now.getFullYear()}: ${left} ${plural(left, 'giorno', 'giorni')} ancora davanti.`;
}
