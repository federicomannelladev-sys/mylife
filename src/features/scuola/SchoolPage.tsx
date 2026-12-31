import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarClock,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Plus,
  Sparkles,
  Timer,
  Trash2,
} from 'lucide-react';
import { db } from '../../db';
import type { Exam, Grade, GradeType, SchoolPeriod, Subject } from '../../db/nuovi-tipi';
import {
  ACCENT_COLORS,
  SCHOOL_PERIODS,
  SCHOOL_PERIOD_LABELS,
  SCHOOL_PERIOD_SHORT_LABELS,
} from '../../db/nuovi-tipi';
import { getSetting, setSetting } from '../../db/settings';
import { createId } from '../../lib/id';
import { formatLongDate, parseISODate, toISODate } from '../../lib/date';
import {
  countdownLabel,
  formatMedia,
  generalAverage,
  subjectAverages,
  upcomingExams,
  colorForIndex,
  periodForDate,
  periodOfGrade,
  periodOfExam,
  periodAverages,
} from '../../lib/stats';
import { monthMatrix } from '../../lib/habits';
import { parseSchoolQuickAdd, quickResultToExam, quickResultToGrade } from '../../lib/schoolQuickAdd';
import { studyMinutesOn } from '../../lib/insights';
import { AnimatedNumber, ProgressRing } from '../../components/ui/ProgressRing';
import { IconBadge } from '../../components/ui/IconBadge';
import { LineChart } from '../../components/ui/Charts';
import { cn } from '../../lib/cn';
import { SubjectPanel } from './SubjectPanel';

const GRADE_TYPES: GradeType[] = ['scritto', 'orale', 'verifica'];
const WEEK_LETTERS = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];
const BLUE = '#38bdf8';
const VIOLET = '#a78bfa';

function formatGrade(value: number): string {
  return value.toFixed(2).replace('.', ',');
}

function TrendChart({ points }: { points: { date: string; value: number }[] }) {
  if (points.length === 0) {
    return (
      <div className="flex h-[190px] items-center justify-center px-4 text-center text-sm text-muted">
        Aggiungi i primi voti per vedere l&apos;andamento.
      </div>
    );
  }
  return (
    <LineChart
      points={points.map((p, i) => ({ label: `${i + 1}`, value: p.value }))}
      height={190}
      color="#22d3ee"
      max={10}
      ariaLabel="Grafico dell'andamento dei voti"
    />
  );
}

export function SchoolPage() {
  const today = useMemo(() => new Date(), []);
  const todayIso = toISODate(today);
  const subjects = useLiveQuery(() => db.subjects.toArray(), []) ?? [];
  const grades = useLiveQuery(() => db.grades.toArray(), []) ?? [];
  const exams = useLiveQuery(() => db.exams.toArray(), []) ?? [];
  const study = useLiveQuery(() => db.studySessions.toArray(), []) ?? [];
  const studyGoalSetting = useLiveQuery(() => getSetting<number>('study.dailyGoalMinutes'), []);

  const [subjectName, setSubjectName] = useState('');
  const [examSubject, setExamSubject] = useState('');
  const [examTitle, setExamTitle] = useState('');
  const [examDate, setExamDate] = useState(todayIso);
  const [examTime, setExamTime] = useState('');
  const [examPeriod, setExamPeriod] = useState<SchoolPeriod>(() => periodForDate(todayIso));
  const [selectedPeriod, setSelectedPeriod] = useState<SchoolPeriod>(() => periodForDate(todayIso));
  const [openSubjectId, setOpenSubjectId] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState(todayIso);
  const [quickText, setQuickText] = useState('');
  const [quickMessage, setQuickMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [cursor, setCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [showExamForm, setShowExamForm] = useState(false);
  const [timerStart, setTimerStart] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const tickRef = useRef<number | null>(null);

  useEffect(() => {
    if (timerStart === null) return;
    const tick = () => setElapsed(Math.floor((Date.now() - timerStart) / 1000));
    tick();
    tickRef.current = window.setInterval(tick, 1000);
    return () => {
      if (tickRef.current) window.clearInterval(tickRef.current);
    };
  }, [timerStart]);

  const sortedSubjects = [...subjects].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const openSubject = sortedSubjects.find((s) => s.id === openSubjectId) ?? null;
  const periodAveragesMap = periodAverages(grades);

  const periodGrades = grades.filter((g) => periodOfGrade(g) === selectedPeriod);
  const averages = subjectAverages(periodGrades);
  const media = generalAverage(periodGrades);
  const recentGrades = [...periodGrades]
    .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '') || (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
    .slice(0, 5);
  const trend = [...periodGrades]
    .sort((a, b) => (a.date ?? '').localeCompare(b.date ?? '') || (a.createdAt ?? '').localeCompare(b.createdAt ?? ''))
    .map((g) => ({ date: g.date, value: g.value }));
  const nextExams = upcomingExams(
    exams.filter((e) => periodOfExam(e) === selectedPeriod),
    today,
  ).slice(0, 5);
  const allUpcoming = upcomingExams(exams, today).slice(0, 5);

  // Debiti: materie con media sotto 6 nel periodo scelto.
  const debiti = sortedSubjects
    .map((s) => ({ subject: s, avg: averages.get(s.id) ?? null }))
    .filter((item): item is { subject: Subject; avg: number } => item.avg !== null && item.avg < 6);

  const selectedExams = exams
    .filter((e) => e.dueDate === selectedDay)
    .sort((a, b) => (a.time ?? '99:99').localeCompare(b.time ?? '99:99'));
  const selectedDateLabel = formatLongDate(parseISODate(selectedDay));

  const studyMinutes = studyMinutesOn(study, todayIso);
  const studyGoal = typeof studyGoalSetting === 'number' && studyGoalSetting > 0 ? studyGoalSetting : 240;
  const studyHours = (studyMinutes / 60).toFixed(1).replace('.', ',');

  const firstAvg = periodAveragesMap.trimestre;
  const secondAvg = periodAveragesMap.pentamestre;
  const comparison = firstAvg !== null && secondAvg !== null ? secondAvg - firstAvg : null;

  const subjectColor = (id: string) => {
    const idx = sortedSubjects.findIndex((s) => s.id === id);
    return idx >= 0 ? colorForIndex(idx, ACCENT_COLORS) : '#a78bfa';
  };
  const nameOf = (id: string) => sortedSubjects.find((s) => s.id === id)?.name ?? 'Materia';

  const addSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = subjectName.trim();
    if (!name) return;
    const subject: Subject = {
      id: createId(),
      name,
      color: colorForIndex(subjects.length, ACCENT_COLORS),
      createdAt: new Date().toISOString(),
    };
    await db.subjects.put(subject);
    setSubjectName('');
  };

  const addExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!examSubject || !examDate) return;
    const exam: Exam = {
      id: createId(),
      subjectId: examSubject,
      title: examTitle.trim() || 'Verifica',
      period: examPeriod,
      dueDate: examDate,
      time: examTime || undefined,
      createdAt: new Date().toISOString(),
    };
    await db.exams.put(exam);
    const examDay = parseISODate(examDate);
    setCursor(new Date(examDay.getFullYear(), examDay.getMonth(), 1));
    setSelectedDay(examDate);
    setExamTitle('');
    setExamTime('');
    setShowExamForm(false);
  };

  const removeSubject = async (subject: Subject) => {
    await db.transaction('rw', [db.subjects, db.grades, db.exams], async () => {
      await db.grades.where('subjectId').equals(subject.id).delete();
      await db.exams.where('subjectId').equals(subject.id).delete();
      await db.subjects.delete(subject.id);
    });
    if (examSubject === subject.id) setExamSubject('');
    if (openSubjectId === subject.id) setOpenSubjectId(null);
  };

  const submitQuick = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseSchoolQuickAdd(quickText, sortedSubjects, today);
    if (!parsed.ok) {
      setQuickMessage({ ok: false, text: parsed.message });
      return;
    }
    if (parsed.result.kind === 'grade') {
      const grade: Grade = quickResultToGrade(parsed.result, createId());
      await db.grades.put(grade);
      setSelectedPeriod(grade.period);
    } else {
      const exam = quickResultToExam(parsed.result, createId());
      await db.exams.put(exam);
      setSelectedPeriod(exam.period);
      const examDay = parseISODate(exam.dueDate);
      setCursor(new Date(examDay.getFullYear(), examDay.getMonth(), 1));
      setSelectedDay(exam.dueDate);
    }
    setQuickMessage({ ok: true, text: parsed.message });
    setQuickText('');
  };

  const addStudyMinutes = async (minutes: number) => {
    if (minutes <= 0) return;
    await db.studySessions.put({
      id: createId(),
      date: todayIso,
      minutes,
      createdAt: new Date().toISOString(),
    });
  };

  const toggleTimer = async () => {
    if (timerStart === null) {
      setTimerStart(Date.now());
      setElapsed(0);
    } else {
      const minutes = Math.max(1, Math.round((Date.now() - timerStart) / 60000));
      setTimerStart(null);
      await addStudyMinutes(minutes);
    }
  };

  const saveStudyGoal = async (value: string) => {
    const minutes = Number(value);
    if (!Number.isFinite(minutes) || minutes <= 0) return;
    await setSetting('study.dailyGoalMinutes', Math.round(minutes));
  };

  const cells = monthMatrix(cursor.getFullYear(), cursor.getMonth());
  const monthTitle = new Intl.DateTimeFormat('it-IT', { month: 'long', year: 'numeric' }).format(cursor);
  const examDates = new Set(exams.filter((e) => e.dueDate).map((e) => e.dueDate));
  const timerLabel = `${String(Math.floor(elapsed / 60)).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}`;

  return (
    <div className="animate-rise space-y-5 md:space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="label text-sky-300">Scuola</p>
          <h1 className="num mt-1 flex items-baseline gap-2 leading-none text-white">
            <span className="text-[32px] md:text-[40px]">{media === null ? '—' : <AnimatedNumber value={media} decimals={2} />}</span>
            <span className="text-sm font-medium text-muted">media generale · {SCHOOL_PERIOD_LABELS[selectedPeriod]}</span>
          </h1>
        </div>
        <div className="flex gap-1.5 rounded-full border border-white/10 bg-white/[0.03] p-1" role="group" aria-label="Periodo scolastico">
          {SCHOOL_PERIODS.map((p) => {
            const active = selectedPeriod === p;
            return (
              <button
                key={p}
                type="button"
                onClick={() => setSelectedPeriod(p)}
                aria-pressed={active}
                className={cn(
                  'rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors',
                  active ? 'brand-gradient text-white' : 'text-muted hover:text-ink',
                )}
              >
                {SCHOOL_PERIOD_SHORT_LABELS[p]}
                <span className="ml-1.5 opacity-80">
                  {periodAveragesMap[p] === null ? '—' : formatGrade(periodAveragesMap[p]!)}
                </span>
              </button>
            );
          })}
        </div>
      </header>

      {comparison !== null && (
        <p className="text-xs text-muted">
          Confronto: <span className="text-white">{SCHOOL_PERIOD_SHORT_LABELS.trimestre} {formatGrade(firstAvg!)}</span> ·{' '}
          <span className="text-white">{SCHOOL_PERIOD_SHORT_LABELS.pentamestre} {formatGrade(secondAvg!)}</span>{' '}
          <span
            className={cn(
              'ml-1 rounded-full px-2 py-0.5 text-[11px] font-medium',
              comparison > 0
                ? 'bg-emerald-400/15 text-emerald-300'
                : comparison < 0
                  ? 'bg-rose-400/15 text-rose-300'
                  : 'bg-white/10 text-muted',
            )}
          >
            {comparison === 0 ? 'stessa media' : `${comparison > 0 ? '+' : '−'}${Math.abs(comparison).toFixed(2).replace('.', ',')} nel pentamestre`}
          </span>
        </p>
      )}

      {/* AGGIUNGI IN FRETTA */}
      <section className="card p-4 md:p-5" aria-label="Aggiungi in fretta">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[15px] font-bold text-white">Aggiungi in fretta</h2>
          <Sparkles className="h-4 w-4 text-sky-300" aria-hidden="true" />
        </div>
        <form onSubmit={submitQuick} className="mt-3 flex flex-col gap-2.5 md:flex-row">
          <label className="sr-only" htmlFor="school-quick-add">
            Aggiungi voto o verifica in fretta
          </label>
          <input
            id="school-quick-add"
            className="field md:flex-1"
            placeholder="Es. «Chimica 8» oppure «verifica storia entro il 6»"
            value={quickText}
            onChange={(e) => setQuickText(e.target.value)}
            autoComplete="off"
          />
          <button type="submit" className="btn-primary shrink-0">
            Aggiungi
          </button>
        </form>
        {quickMessage && (
          <p role="status" className={cn('mt-2 text-xs font-medium', quickMessage.ok ? 'text-emerald-300' : 'text-rose-300')}>
            {quickMessage.text}
          </p>
        )}
        <p className="mt-2 text-[11px] text-muted">
          Capisce voti («Chimica 8», «Chimica 8,5 orale») e verifiche («verifica storia entro il 6»).
        </p>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3 lg:gap-6">
        {/* MATERIE */}
        <section className="card flex flex-col p-4 md:p-6">
          <h2 className="text-[15px] font-bold text-sky-300">
            Materie <span className="font-medium text-muted">· {SCHOOL_PERIOD_LABELS[selectedPeriod]}</span>
          </h2>
          <ul className="mt-3 flex-1 space-y-0.5">
            {sortedSubjects.length === 0 && (
              <li className="py-6 text-center text-sm text-muted">Nessuna materia. Aggiungine una qui sotto.</li>
            )}
            {sortedSubjects.map((subject) => {
              const avg = averages.get(subject.id);
              return (
                <li key={subject.id} className="group flex items-center gap-2 rounded-xl px-2 py-2.5 transition-colors hover:bg-white/[0.04]">
                  <button
                    type="button"
                    onClick={() => setOpenSubjectId(subject.id)}
                    aria-label={`Apri voti di ${subject.name}`}
                    className="flex min-w-0 flex-1 items-center gap-3 rounded-xl text-left"
                  >
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: subjectColor(subject.id) }} />
                    <span className="flex-1 truncate text-[15px] text-white">{subject.name}</span>
                    <span className="num text-[20px] text-white">{avg == null ? '—' : formatGrade(avg)}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void removeSubject(subject)}
                    aria-label={`Elimina materia ${subject.name}`}
                    className="p-2 text-muted/50 transition-colors hover:text-rose-300 lg:opacity-0 lg:group-hover:opacity-100"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
          <form onSubmit={addSubject} className="mt-4 flex gap-2 border-t border-white/10 pt-4">
            <input
              className="field"
              placeholder="Nuova materia (es. Chimica)"
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              aria-label="Nome nuova materia"
            />
            <button type="submit" className="btn-ghost shrink-0" aria-label="Aggiungi materia">
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </section>

        {/* ANDAMENTO */}
        <section className="card flex flex-col p-4 md:p-6">
          <h2 className="text-center text-[15px] font-bold text-sky-300">
            Andamento <span className="font-medium text-muted">· {SCHOOL_PERIOD_LABELS[selectedPeriod]}</span>
          </h2>
          <div className="mt-2 flex-1">
            <TrendChart points={trend} />
          </div>
          <div className="mt-4 flex justify-center">
            <ProgressRing percent={Math.round((media ?? 0) * 10)} size={140} stroke={13} from="#22d3ee" to="#a855f7" label="Media in decimi">
              <span className="label">Media</span>
              <span className="num text-3xl text-white">{media === null ? '—' : formatMedia(media)}</span>
            </ProgressRing>
          </div>
          <p className="mt-2 text-center text-[11px] text-muted">Media su 10 · nessun peso · due decimali</p>
        </section>

        {/* VERIFICHE E VOTI */}
        <div className="flex flex-col gap-5 md:gap-6">
          <section className="card p-4 md:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-bold text-violet-300">
                Debiti e verifiche <span className="font-medium text-muted">· {SCHOOL_PERIOD_SHORT_LABELS[selectedPeriod]}</span>
              </h2>
              <button
                type="button"
                onClick={() => setShowExamForm((v) => !v)}
                className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/10"
              >
                <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                Verifica
              </button>
            </div>

            {debiti.length > 0 && (
              <ul className="mt-3 space-y-1.5" aria-label="Debiti">
                {debiti.map((item) => (
                  <li key={item.subject.id} className="flex items-center justify-between gap-2 rounded-xl bg-rose-400/10 px-3 py-2 text-sm">
                    <span className="text-rose-200">Debito · {item.subject.name}</span>
                    <span className="font-semibold text-rose-300">{formatGrade(item.avg)}</span>
                  </li>
                ))}
              </ul>
            )}

            <ul className="mt-3 space-y-1.5" aria-label="Prossime verifiche">
              {nextExams.length === 0 && debiti.length === 0 && (
                <li className="py-3 text-center text-sm text-muted">Nessun debito e nessuna verifica in programma.</li>
              )}
              {nextExams.map((exam) => (
                <li key={exam.id} className="group flex items-center justify-between gap-2 rounded-xl bg-amber-400/10 px-3 py-2 text-sm">
                  <span className="min-w-0 truncate text-amber-100">
                    {nameOf(exam.subjectId)} {exam.title !== 'Verifica' ? `· ${exam.title}` : ''}
                    {exam.time ? ` · ${exam.time}` : ''}
                  </span>
                  <span className="flex shrink-0 items-center gap-1">
                    <span className="text-[11px] font-medium text-amber-200/80">{countdownLabel(exam.dueDate, today)}</span>
                    <button
                      type="button"
                      onClick={() => void db.exams.delete(exam.id)}
                      aria-label={`Elimina verifica ${exam.title}`}
                      className="p-1 text-muted/60 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </span>
                </li>
              ))}
            </ul>

            {showExamForm && (
              <form onSubmit={addExam} className="mt-3 grid grid-cols-2 gap-2 border-t border-white/10 pt-3">
                <select
                  className="field"
                  value={examSubject}
                  onChange={(e) => setExamSubject(e.target.value)}
                  aria-label="Materia verifica"
                >
                  <option value="">Materia…</option>
                  {sortedSubjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <input
                  className="field"
                  type="date"
                  value={examDate}
                  onChange={(e) => {
                    setExamDate(e.target.value);
                    if (e.target.value) setExamPeriod(periodForDate(e.target.value));
                  }}
                  aria-label="Data verifica"
                />
                <input
                  className="field"
                  placeholder="Argomento (facoltativo)"
                  value={examTitle}
                  onChange={(e) => setExamTitle(e.target.value)}
                  aria-label="Argomento verifica"
                />
                <input
                  className="field"
                  type="time"
                  value={examTime}
                  onChange={(e) => setExamTime(e.target.value)}
                  aria-label="Orario verifica"
                />
                <select
                  className="field col-span-2"
                  value={examPeriod}
                  onChange={(e) => setExamPeriod(e.target.value as SchoolPeriod)}
                  aria-label="Periodo verifica"
                >
                  {SCHOOL_PERIODS.map((p) => (
                    <option key={p} value={p}>
                      {SCHOOL_PERIOD_LABELS[p]}
                    </option>
                  ))}
                </select>
                <button type="submit" className="btn-primary col-span-2">
                  Aggiungi verifica
                </button>
              </form>
            )}
          </section>

          <section className="card flex-1 p-4 md:p-6">
            <h2 className="text-[15px] font-bold text-violet-300">
              Voti recenti <span className="font-medium text-muted">· {SCHOOL_PERIOD_LABELS[selectedPeriod]}</span>
            </h2>
            <ul className="mt-3 space-y-1.5">
              {recentGrades.length === 0 && <li className="py-3 text-center text-sm text-muted">Nessun voto in questo periodo.</li>}
              {recentGrades.map((grade) => (
                <li key={grade.id} className="group flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/[0.04] px-3 py-2">
                  <span className="min-w-0 truncate text-sm text-white">
                    {nameOf(grade.subjectId)} <span className="text-muted">·</span>{' '}
                    <span className="font-semibold text-sky-300">{formatGrade(grade.value)}</span>{' '}
                    <span className="text-muted">{grade.type}</span>
                  </span>
                  <div className="flex items-center gap-0.5">
                    {GRADE_TYPES.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => void db.grades.put({ ...grade, type: t })}
                        className={cn(
                          'rounded-full px-2 py-0.5 text-[10px] font-medium transition-colors',
                          grade.type === t ? 'bg-violet-400/25 text-violet-200' : 'text-muted hover:text-white',
                        )}
                        title={`Imposta tipo: ${t}`}
                      >
                        {t}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        void db.grades.put({
                          ...grade,
                          period: periodOfGrade(grade) === 'trimestre' ? 'pentamestre' : 'trimestre',
                        })
                      }
                      className="ml-1 rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] font-medium text-muted transition-colors hover:text-white"
                      title="Sposta voto nell'altro periodo"
                    >
                      {SCHOOL_PERIOD_SHORT_LABELS[periodOfGrade(grade)]}
                    </button>
                    <button
                      type="button"
                      onClick={() => void db.grades.delete(grade.id)}
                      aria-label={`Elimina voto ${nameOf(grade.subjectId)}`}
                      className="ml-1 p-1.5 text-muted/50 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      {/* CALENDARIO, EVENTI DI OGGI, STUDIO */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3 lg:gap-6">
        <section className="card p-4 md:p-6" aria-label="Calendario scolastico">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-bold text-sky-300">Calendario</h2>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
                className="rounded-full p-1.5 text-muted hover:bg-white/10 hover:text-white"
                aria-label="Mese precedente"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="w-28 text-center text-xs font-medium capitalize text-white">{monthTitle}</span>
              <button
                type="button"
                onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
                className="rounded-full p-1.5 text-muted hover:bg-white/10 hover:text-white"
                aria-label="Mese successivo"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-7 gap-1.5 text-center text-[10px] font-semibold uppercase tracking-wide text-muted">
            {WEEK_LETTERS.map((d, i) => (
              <span key={i}>{d}</span>
            ))}
          </div>
          <div className="mt-1.5 grid grid-cols-7 gap-1.5">
            {cells.map((iso, i) => {
              if (!iso) return <span key={`empty-${i}`} />;
              const hasExam = examDates.has(iso);
              const isSelected = iso === selectedDay;
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setSelectedDay(iso)}
                  aria-label={formatLongDate(parseISODate(iso))}
                  aria-pressed={isSelected}
                  className={cn(
                    'relative flex aspect-square items-center justify-center rounded-xl text-xs font-medium transition-colors',
                    isSelected
                      ? 'bg-violet-400/35 text-white ring-2 ring-violet-300'
                      : iso === todayIso
                        ? 'bg-sky-400/20 text-sky-100 ring-1 ring-sky-300/60'
                        : 'bg-white/[0.04] text-muted hover:bg-white/10',
                    hasExam && !isSelected && 'bg-violet-400/25 text-white',
                  )}
                >
                  {Number(iso.slice(8, 10))}
                  {hasExam && <span className="absolute bottom-1 h-1 w-1 rounded-full bg-violet-300" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-[11px] text-muted">Pallino viola: verifica o interrogazione in programma.</p>
        </section>

        <section className="card p-4 md:p-6" aria-label="Impegni del giorno">
          <h2 className="flex items-center gap-2 text-[15px] font-bold text-sky-300">
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
            Impegni del giorno
          </h2>
          <p className="mt-1 text-[11px] capitalize text-muted">{selectedDateLabel}</p>
          <ul className="mt-3 space-y-2">
            {selectedExams.length === 0 && (
              <li className="rounded-2xl border border-dashed border-white/10 px-4 py-6 text-center text-sm text-muted">
                Nessun impegno per questo giorno.
              </li>
            )}
            {selectedExams.map((exam) => (
              <li key={exam.id} className="flex items-center gap-3 rounded-2xl bg-white/[0.04] px-3.5 py-3">
                <IconBadge icon={GraduationCap} color={VIOLET} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white">
                    {exam.title} · {nameOf(exam.subjectId)}
                  </p>
                  <p className="text-[11px] text-muted">{exam.time ? `Ore ${exam.time}` : 'Senza orario'}</p>
                </div>
              </li>
            ))}
          </ul>
          {allUpcoming.length > 0 && (
            <p className="mt-3 text-[11px] text-muted">
              Prossima: {nameOf(allUpcoming[0]!.subjectId)} · {countdownLabel(allUpcoming[0]!.dueDate, today)}
            </p>
          )}
        </section>

        <section className="card p-4 md:p-6" aria-label="Studio di oggi">
          <h2 className="flex items-center gap-2 text-[15px] font-bold text-sky-300">
            <Timer className="h-4 w-4" aria-hidden="true" />
            Studio di oggi
          </h2>
          <div className="mt-3 flex items-end justify-between gap-3">
            <p className="num text-[32px] leading-none text-white">{studyMinutes > 0 ? `${studyHours} h` : '—'}</p>
            <label className="flex items-center gap-2 text-[11px] text-muted">
              Obiettivo
              <input
                className="field min-h-[36px] w-20 px-2 py-1 text-center text-xs"
                type="number"
                min={10}
                step={10}
                defaultValue={studyGoal}
                onBlur={(e) => void saveStudyGoal(e.target.value)}
                aria-label="Obiettivo studio giornaliero in minuti"
              />
              min
            </label>
          </div>
          <div className="progress-track mt-3">
            <div
              className="progress-fill"
              style={{
                width: `${Math.min(100, Math.round((studyMinutes / studyGoal) * 100))}%`,
                background: BLUE,
                boxShadow: `0 0 12px ${BLUE}99`,
              }}
            />
          </div>
          {timerStart !== null && <p className="mt-3 text-center text-sm font-semibold brand-text">Timer: {timerLabel}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => void toggleTimer()} className={timerStart === null ? 'btn-primary flex-1' : 'btn-ghost flex-1'}>
              {timerStart === null ? 'Inizia studio' : 'Ferma e salva'}
            </button>
            <button type="button" onClick={() => void addStudyMinutes(30)} className="btn-ghost">
              +30 min
            </button>
          </div>
          {studyMinutes > 0 && (
            <button
              type="button"
              onClick={async () => {
                const todaySessions = study.filter((s) => s.date === todayIso);
                await db.studySessions.bulkDelete(todaySessions.map((s) => s.id));
              }}
              className="mt-2 text-[11px] text-muted underline-offset-2 hover:text-rose-300 hover:underline"
            >
              Azzera studio di oggi
            </button>
          )}
        </section>
      </div>

      {openSubject && (
        <SubjectPanel
          subject={openSubject}
          grades={grades.filter((g) => g.subjectId === openSubject.id)}
          onClose={() => setOpenSubjectId(null)}
        />
      )}
    </div>
  );
}

export default SchoolPage;
