import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import { CalendarClock, Plus, Trash2 } from 'lucide-react';
import { db } from '../../db';
import type { Exam, Grade, GradeType, SchoolPeriod, Subject } from '../../db/nuovi-tipi';
import {
  ACCENT_COLORS,
  SCHOOL_PERIODS,
  SCHOOL_PERIOD_LABELS,
  SCHOOL_PERIOD_SHORT_LABELS,
} from '../../db/nuovi-tipi';
import { createId } from '../../lib/id';
import { toISODate } from '../../lib/date';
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
import { AnimatedNumber, ProgressRing } from '../../components/ui/ProgressRing';
import { cn } from '../../lib/cn';
import { SubjectPanel } from './SubjectPanel';

const GRADE_TYPES: GradeType[] = ['scritto', 'orale', 'verifica'];

function formatGrade(value: number): string {
  return value.toFixed(2).replace('.', ',');
}

function TrendChart({ points }: { points: { date: string; value: number }[] }) {
  const width = 520;
  const height = 210;
  const padX = 28;
  const padY = 24;
  if (points.length === 0) {
    return (
      <div className="flex h-[210px] items-center justify-center text-sm text-muted">
        Aggiungi i primi voti per vedere l'andamento.
      </div>
    );
  }
  const minV = 0;
  const maxV = 10;
  const stepX = points.length > 1 ? (width - padX * 2) / (points.length - 1) : 0;
  const coords = points.map((p, i) => {
    const x = points.length > 1 ? padX + i * stepX : width / 2;
    const y = padY + (1 - (p.value - minV) / (maxV - minV)) * (height - padY * 2);
    return [x, y] as const;
  });
  const line = coords.map(([x, y]) => `${x},${y}`).join(' ');
  const area = `${padX},${height - padY} ${line} ${coords[coords.length - 1]![0]},${height - padY}`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-[210px] w-full" role="img" aria-label="Grafico dell'andamento dei voti">
      <defs>
        <linearGradient id="trendLine" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="100%" stopColor="#c084fc" />
        </linearGradient>
        <linearGradient id="trendArea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 2.5, 5, 7.5, 10].map((v) => {
        const y = padY + (1 - v / 10) * (height - padY * 2);
        return (
          <g key={v}>
            <line x1={padX} y1={y} x2={width - padX} y2={y} stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
            <text x={4} y={y + 4} fontSize="10" fill="rgba(166,158,196,0.8)">
              {v}
            </text>
          </g>
        );
      })}
      <polygon points={area} fill="url(#trendArea)" />
      <polyline
        points={line}
        fill="none"
        stroke="url(#trendLine)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ filter: 'drop-shadow(0 0 8px rgba(139,92,246,0.7))' }}
      />
      {coords.map(([x, y], i) => (
        <circle
          key={i}
          cx={x}
          cy={y}
          r="4.5"
          fill="#22d3ee"
          stroke="#0b0820"
          strokeWidth="2"
          className="animate-fade-in"
          style={{ animationDelay: `${i * 60}ms` }}
        />
      ))}
    </svg>
  );
}

export function SchoolPage() {
  const today = useMemo(() => new Date(), []);
  const todayIso = toISODate(today);
  const subjects = useLiveQuery(() => db.subjects.toArray(), []) ?? [];
  const grades = useLiveQuery(() => db.grades.toArray(), []) ?? [];
  const exams = useLiveQuery(() => db.exams.toArray(), []) ?? [];

  const [subjectName, setSubjectName] = useState('');
  const [gradeSubject, setGradeSubject] = useState('');
  const [gradeValue, setGradeValue] = useState('');
  const [gradeType, setGradeType] = useState<GradeType>('scritto');
  const [gradeDate, setGradeDate] = useState(todayIso);
  const [gradePeriod, setGradePeriod] = useState<SchoolPeriod>(() => periodForDate(todayIso));
  const [examSubject, setExamSubject] = useState('');
  const [examTitle, setExamTitle] = useState('');
  const [examDate, setExamDate] = useState(todayIso);
  const [examPeriod, setExamPeriod] = useState<SchoolPeriod>(() => periodForDate(todayIso));
  const [selectedPeriod, setSelectedPeriod] = useState<SchoolPeriod>(() => periodForDate(todayIso));
  const [openSubjectId, setOpenSubjectId] = useState<string | null>(null);

  const sortedSubjects = [...subjects].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const openSubject = sortedSubjects.find((s) => s.id === openSubjectId) ?? null;
  const periodAveragesMap = periodAverages(grades);

  const periodGrades = grades.filter((g) => periodOfGrade(g) === selectedPeriod);
  const averages = subjectAverages(periodGrades);
  const media = generalAverage(periodGrades);
  const recentGrades = [...periodGrades]
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);
  const trend = [...periodGrades]
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt))
    .map((g) => ({ date: g.date, value: g.value }));
  const nextExams = upcomingExams(
    exams.filter((e) => periodOfExam(e) === selectedPeriod),
    today,
  ).slice(0, 4);

  const firstAvg = periodAveragesMap.trimestre;
  const secondAvg = periodAveragesMap.pentamestre;
  const comparison =
    firstAvg !== null && secondAvg !== null ? secondAvg - firstAvg : null;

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
    if (!gradeSubject) setGradeSubject(subject.id);
  };

  const addGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = Number(gradeValue.replace(',', '.'));
    if (!gradeSubject || !Number.isFinite(value) || value < 0 || value > 10) return;
    const grade: Grade = {
      id: createId(),
      subjectId: gradeSubject,
      value,
      type: gradeType,
      period: gradePeriod,
      date: gradeDate,
      createdAt: new Date().toISOString(),
    };
    await db.grades.put(grade);
    setGradeValue('');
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
      createdAt: new Date().toISOString(),
    };
    await db.exams.put(exam);
    setExamTitle('');
  };

  const removeSubject = async (subject: Subject) => {
    await db.transaction('rw', [db.subjects, db.grades, db.exams], async () => {
      await db.grades.where('subjectId').equals(subject.id).delete();
      await db.exams.where('subjectId').equals(subject.id).delete();
      await db.subjects.delete(subject.id);
    });
    if (gradeSubject === subject.id) setGradeSubject('');
    if (examSubject === subject.id) setExamSubject('');
  };

  return (
    <div className="animate-rise">
      <header className="text-center">
        <p className="label text-cyan-300">SCUOLA</p>
        <h1 className="serif mt-1 text-[64px] leading-none text-white md:text-[96px]">
          {media === null ? '—' : <AnimatedNumber value={media} decimals={2} />}
        </h1>
        <p className="mt-1 flex flex-wrap items-center justify-center gap-2 text-[15px] text-white/80">
          <span>media generale</span>
          <span className="rounded-full bg-violet-400/20 px-2.5 py-0.5 text-xs font-medium uppercase tracking-wider text-violet-200">
            {SCHOOL_PERIOD_LABELS[selectedPeriod]}
          </span>
          <span className="rounded-full bg-cyan-400/15 px-2.5 py-0.5 text-xs font-medium text-cyan-300">
            {sortedSubjects.length} {sortedSubjects.length === 1 ? 'materia' : 'materie'}
          </span>
        </p>
      </header>

      {/* SELEZIONE PERIODO + CONFRONTO */}
      <div className="mt-6 md:mt-8" role="group" aria-label="Periodo scolastico">
        <div className="grid grid-cols-2 gap-3">
          {SCHOOL_PERIODS.map((p) => {
            const active = selectedPeriod === p;
            return (
              <button
                key={p}
                type="button"
                onClick={() => setSelectedPeriod(p)}
                aria-pressed={active}
                className={cn(
                  'glass flex min-h-[68px] items-center justify-between gap-2 px-4 py-3 text-left transition-colors md:px-6',
                  active
                    ? 'border-violet-300/50 bg-violet-400/15 text-white'
                    : 'text-muted hover:border-white/20 hover:text-white',
                )}
              >
                <span className="flex flex-col">
                  <span
                    className={cn(
                      'text-[11px] font-semibold uppercase tracking-[0.14em] md:text-xs',
                      active ? 'text-cyan-300' : 'text-muted',
                    )}
                  >
                    {SCHOOL_PERIOD_LABELS[p]}
                  </span>
                  <span className="mt-0.5 text-[11px] text-muted md:text-xs">
                    {periodAveragesMap[p] === null ? 'nessun voto' : 'media del periodo'}
                  </span>
                </span>
                <span className="serif text-2xl font-semibold text-white md:text-3xl">
                  {periodAveragesMap[p] === null ? '—' : formatGrade(periodAveragesMap[p]!)}
                </span>
              </button>
            );
          })}
        </div>
        {comparison !== null && (
          <p className="mt-3 text-center text-xs text-muted md:text-sm">
            Confronto:{' '}
            <span className="text-white">
              {SCHOOL_PERIOD_SHORT_LABELS.trimestre} {formatGrade(firstAvg!)}
            </span>{' '}
            <span className="text-muted">·</span>{' '}
            <span className="text-white">
              {SCHOOL_PERIOD_SHORT_LABELS.pentamestre} {formatGrade(secondAvg!)}
            </span>{' '}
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
              {comparison === 0
                ? 'stessa media'
                : `${comparison > 0 ? '+' : '−'}${Math.abs(comparison).toFixed(2).replace('.', ',')} nel pentamestre`}
            </span>
          </p>
        )}
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 md:mt-6 md:grid-cols-3 md:gap-6">
        {/* MATERIE */}
        <section className="glass flex flex-col p-5 md:p-6">
          <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-cyan-300">
            Materie <span className="text-muted">· {SCHOOL_PERIOD_LABELS[selectedPeriod]}</span>
          </h2>
          <ul className="mt-4 flex-1 space-y-1">
            {sortedSubjects.length === 0 && (
              <li className="py-6 text-center text-sm text-muted">Nessuna materia. Aggiungine una qui sotto.</li>
            )}
            {sortedSubjects.map((subject) => {
              const avg = averages.get(subject.id);
              return (
                <li
                  key={subject.id}
                  className="group flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-white/[0.04]"
                >
                  <button
                    type="button"
                    onClick={() => setOpenSubjectId(subject.id)}
                    aria-label={`Apri voti di ${subject.name}`}
                    className="flex min-w-0 flex-1 items-center gap-3 rounded-xl text-left"
                  >
                    <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: subjectColor(subject.id) }} />
                    <span className="flex-1 truncate text-[17px] text-white">{subject.name}</span>
                    <span className="serif text-[26px] font-semibold text-white">{avg == null ? '—' : formatGrade(avg)}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSubject(subject)}
                    aria-label={`Elimina materia ${subject.name}`}
                    className="p-2 text-muted/40 transition-colors hover:text-rose-300 md:opacity-0 md:group-hover:opacity-100"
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

        {/* ANDAMENTO (solo PC: su telefono resta la media in alto) */}
        <section className="glass hidden flex-col p-6 md:flex">
          <h2 className="text-center text-sm font-semibold uppercase tracking-[0.18em] text-cyan-300">
            Andamento <span className="text-muted">· {SCHOOL_PERIOD_LABELS[selectedPeriod]}</span>
          </h2>
          <div className="mt-2 flex-1">
            <TrendChart points={trend} />
          </div>
          <div className="mt-4 flex justify-center">
            <ProgressRing percent={Math.round((media ?? 0) * 10)} size={150} stroke={14} from="#22d3ee" to="#c084fc" label="Media in decimi">
              <span className="label">Media</span>
              <span className="serif text-3xl text-white">{media === null ? '—' : formatMedia(media)}</span>
            </ProgressRing>
          </div>
          <p className="mt-2 text-center text-[11px] text-muted">Media su 10 · nessun peso</p>
        </section>

        {/* VERIFICHE + VOTI */}
        <div className="flex flex-col gap-5 md:gap-6">
          <section className="glass hidden p-6 md:block">
            <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-cyan-300">
              Prossime verifiche <span className="text-muted">· {SCHOOL_PERIOD_LABELS[selectedPeriod]}</span>
            </h2>
            <ul className="mt-3 space-y-2">
              {nextExams.length === 0 && (
                <li className="py-3 text-center text-sm text-muted">Nessuna verifica in programma.</li>
              )}
              {nextExams.map((exam) => (
                <li key={exam.id} className="group flex items-center justify-between rounded-xl bg-white/[0.04] px-3 py-2">
                  <span className="text-sm text-amber-200">
                    {nameOf(exam.subjectId)} {exam.title !== 'Verifica' ? `· ${exam.title}` : ''} · {countdownLabel(exam.dueDate, today)}
                  </span>
                  <button
                    type="button"
                    onClick={() => db.exams.delete(exam.id)}
                    aria-label={`Elimina verifica ${exam.title}`}
                    className="p-1.5 text-muted/40 transition-colors hover:text-rose-300 md:opacity-0 md:group-hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
            <form onSubmit={addExam} className="mt-3 grid grid-cols-[1fr_1fr] gap-2 border-t border-white/10 pt-3">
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
                className="field col-span-2"
                placeholder="Argomento (facoltativo)"
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                aria-label="Argomento verifica"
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
              <button type="submit" className="btn-ghost col-span-2">
                <CalendarClock className="h-4 w-4" aria-hidden="true" />
                Aggiungi verifica
              </button>
            </form>
          </section>

          <section className="glass flex-1 p-5 md:p-6">
            <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-violet-300">
              Voti recenti <span className="text-muted">· {SCHOOL_PERIOD_LABELS[selectedPeriod]}</span>
            </h2>
            <ul className="mt-3 space-y-2">
              {recentGrades.length === 0 && (
                <li className="py-3 text-center text-sm text-muted">Nessun voto in questo periodo.</li>
              )}
              {recentGrades.map((grade) => (
                <li key={grade.id} className="group flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/[0.04] px-3 py-2">
                  <span className="text-sm text-white">
                    {nameOf(grade.subjectId)} <span className="text-muted">·</span>{' '}
                    <span className="text-cyan-300">{formatGrade(grade.value)}</span>{' '}
                    <span className="text-muted">{grade.type}</span>
                  </span>
                  <div className="flex items-center gap-1">
                    {GRADE_TYPES.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => db.grades.put({ ...grade, type: t })}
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
                        db.grades.put({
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
                      onClick={() => db.grades.delete(grade.id)}
                      aria-label={`Elimina voto ${nameOf(grade.subjectId)}`}
                      className="ml-1 p-1.5 text-muted/40 hover:text-rose-300"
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

      {openSubject && (
        <SubjectPanel
          subject={openSubject}
          grades={grades.filter((g) => g.subjectId === openSubject.id)}
          onClose={() => setOpenSubjectId(null)}
        />
      )}

      {/* Aggiunta rapida voto */}
      <section className="glass mt-5 p-5 md:mt-6 md:p-6">
        <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-cyan-300">Aggiungi un voto</h2>
        {sortedSubjects.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Crea prima una materia, poi potrai aggiungere i voti.</p>
        ) : (
          <form
            onSubmit={addGrade}
            className="mt-4 grid grid-cols-2 items-end gap-3 md:grid-cols-[1.4fr_0.7fr_0.9fr_1fr_1.1fr_auto]"
          >
            <label className="col-span-2 flex flex-col gap-1.5 text-xs text-muted md:col-span-1">
              Materia
              <select className="field" value={gradeSubject} onChange={(e) => setGradeSubject(e.target.value)}>
                <option value="">Scegli…</option>
                {sortedSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-xs text-muted">
              Voto (decimi)
              <input
                className="field"
                inputMode="decimal"
                placeholder="8"
                value={gradeValue}
                onChange={(e) => setGradeValue(e.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs text-muted">
              Tipo
              <select className="field" value={gradeType} onChange={(e) => setGradeType(e.target.value as GradeType)}>
                {GRADE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-xs text-muted">
              Data
              <input
                className="field"
                type="date"
                value={gradeDate}
                onChange={(e) => {
                  setGradeDate(e.target.value);
                  if (e.target.value) setGradePeriod(periodForDate(e.target.value));
                }}
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs text-muted">
              Periodo
              <select
                className="field"
                value={gradePeriod}
                onChange={(e) => setGradePeriod(e.target.value as SchoolPeriod)}
              >
                {SCHOOL_PERIODS.map((p) => (
                  <option key={p} value={p}>
                    {SCHOOL_PERIOD_LABELS[p]}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="btn-primary col-span-2 md:col-span-1">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Salva voto
            </button>
          </form>
        )}
      </section>
    </div>
  );
}

export default SchoolPage;
