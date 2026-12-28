import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { db } from '../../db';
import type { Grade, GradeType, SchoolPeriod, Subject } from '../../db/nuovi-tipi';
import {
  SCHOOL_PERIODS,
  SCHOOL_PERIOD_LABELS,
  SCHOOL_PERIOD_SHORT_LABELS,
} from '../../db/nuovi-tipi';
import { createId } from '../../lib/id';
import { toISODate } from '../../lib/date';
import { generalAverage, periodForDate, periodOfGrade } from '../../lib/stats';
import { cn } from '../../lib/cn';

const GRADE_TYPES: GradeType[] = ['scritto', 'orale', 'verifica'];

function formatGrade(value: number): string {
  return value.toFixed(2).replace('.', ',');
}

function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return y && m && d ? `${d}/${m}/${y}` : iso;
}

interface SubjectPanelProps {
  subject: Subject;
  grades: Grade[];
  onClose: () => void;
}

export function SubjectPanel({ subject, grades, onClose }: SubjectPanelProps) {
  const todayIso = toISODate(new Date());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [editType, setEditType] = useState<GradeType>('scritto');
  const [editDate, setEditDate] = useState(todayIso);
  const [editPeriod, setEditPeriod] = useState<SchoolPeriod>(() => periodForDate(todayIso));

  const [adding, setAdding] = useState(false);
  const [newValue, setNewValue] = useState('');
  const [newType, setNewType] = useState<GradeType>('scritto');
  const [newDate, setNewDate] = useState(todayIso);
  const [newPeriod, setNewPeriod] = useState<SchoolPeriod>(() => periodForDate(todayIso));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const sorted = [...grades].sort(
    (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
  );
  const media = generalAverage(grades);
  const trimestre = generalAverage(grades.filter((g) => periodOfGrade(g) === 'trimestre'));
  const pentamestre = generalAverage(grades.filter((g) => periodOfGrade(g) === 'pentamestre'));

  const startEdit = (grade: Grade) => {
    setEditingId(grade.id);
    setEditValue(String(grade.value).replace('.', ','));
    setEditType(grade.type);
    setEditDate(grade.date);
    setEditPeriod(periodOfGrade(grade));
  };

  const saveEdit = async (e: React.FormEvent, grade: Grade) => {
    e.preventDefault();
    const value = Number(editValue.replace(',', '.'));
    if (!Number.isFinite(value) || value < 0 || value > 10 || !editDate) return;
    await db.grades.put({
      ...grade,
      value,
      type: editType,
      date: editDate,
      period: editPeriod,
    });
    setEditingId(null);
  };

  const startAdd = () => {
    setAdding(true);
    setEditingId(null);
    setNewValue('');
    setNewType('scritto');
    setNewDate(todayIso);
    setNewPeriod(periodForDate(todayIso));
  };

  const saveNew = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = Number(newValue.replace(',', '.'));
    if (!Number.isFinite(value) || value < 0 || value > 10 || !newDate) return;
    const grade: Grade = {
      id: createId(),
      subjectId: subject.id,
      value,
      type: newType,
      date: newDate,
      period: newPeriod,
      createdAt: new Date().toISOString(),
    };
    await db.grades.put(grade);
    setAdding(false);
    setNewValue('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm md:items-center md:p-6"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="glass animate-rise flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl md:rounded-3xl"
        role="dialog"
        aria-modal="true"
        aria-label={`Voti di ${subject.name}`}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-3 border-b border-white/10 p-5 md:p-6">
          <div className="min-w-0">
            <p className="label text-cyan-300">MATERIA</p>
            <h2 className="mt-1 flex items-center gap-2 text-xl font-semibold text-white md:text-2xl">
              <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: subject.color }} />
              <span className="truncate">{subject.name}</span>
            </h2>
            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted md:text-sm">
              <span>
                Media <span className="serif text-base text-white">{media == null ? '—' : formatGrade(media)}</span>
              </span>
              <span>
                {SCHOOL_PERIOD_SHORT_LABELS.trimestre}{' '}
                <span className="serif text-base text-white">{trimestre == null ? '—' : formatGrade(trimestre)}</span>
              </span>
              <span>
                {SCHOOL_PERIOD_SHORT_LABELS.pentamestre}{' '}
                <span className="serif text-base text-white">{pentamestre == null ? '—' : formatGrade(pentamestre)}</span>
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi"
            className="rounded-full p-2 text-muted transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-5 md:p-6">
          <button type="button" onClick={startAdd} className="btn-primary w-full">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Aggiungi voto
          </button>

          {adding && (
            <form onSubmit={saveNew} className="mt-4 grid grid-cols-2 items-end gap-3 rounded-2xl bg-white/[0.04] p-4">
              <label className="flex flex-col gap-1.5 text-xs text-muted">
                Voto (decimi)
                <input
                  className="field"
                  inputMode="decimal"
                  placeholder="8"
                  value={newValue}
                  onChange={(e) => setNewValue(e.target.value)}
                  autoFocus
                />
              </label>
              <label className="flex flex-col gap-1.5 text-xs text-muted">
                Tipo
                <select className="field" value={newType} onChange={(e) => setNewType(e.target.value as GradeType)}>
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
                  value={newDate}
                  onChange={(e) => {
                    setNewDate(e.target.value);
                    if (e.target.value) setNewPeriod(periodForDate(e.target.value));
                  }}
                />
              </label>
              <label className="flex flex-col gap-1.5 text-xs text-muted">
                Periodo
                <select
                  className="field"
                  value={newPeriod}
                  onChange={(e) => setNewPeriod(e.target.value as SchoolPeriod)}
                >
                  {SCHOOL_PERIODS.map((p) => (
                    <option key={p} value={p}>
                      {SCHOOL_PERIOD_LABELS[p]}
                    </option>
                  ))}
                </select>
              </label>
              <div className="col-span-2 flex gap-2">
                <button type="submit" className="btn-primary flex-1">
                  Salva voto
                </button>
                <button type="button" onClick={() => setAdding(false)} className="btn-ghost">
                  Annulla
                </button>
              </div>
            </form>
          )}

          <h3 className="mt-5 text-sm font-semibold uppercase tracking-[0.18em] text-violet-300">
            Storico voti <span className="text-muted">· {grades.length}</span>
          </h3>
          <ul className="mt-3 space-y-2">
            {sorted.length === 0 && (
              <li className="py-6 text-center text-sm text-muted">Nessun voto per questa materia.</li>
            )}
            {sorted.map((grade) => {
              const period = periodOfGrade(grade);
              if (editingId === grade.id) {
                return (
                  <li key={grade.id} className="rounded-xl bg-white/[0.06] p-3">
                    <form onSubmit={(e) => saveEdit(e, grade)} className="grid grid-cols-2 items-end gap-3">
                      <label className="flex flex-col gap-1.5 text-xs text-muted">
                        Voto (decimi)
                        <input
                          className="field"
                          inputMode="decimal"
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          autoFocus
                        />
                      </label>
                      <label className="flex flex-col gap-1.5 text-xs text-muted">
                        Tipo
                        <select className="field" value={editType} onChange={(e) => setEditType(e.target.value as GradeType)}>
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
                          value={editDate}
                          onChange={(e) => setEditDate(e.target.value)}
                        />
                      </label>
                      <label className="flex flex-col gap-1.5 text-xs text-muted">
                        Periodo
                        <select
                          className="field"
                          value={editPeriod}
                          onChange={(e) => setEditPeriod(e.target.value as SchoolPeriod)}
                        >
                          {SCHOOL_PERIODS.map((p) => (
                            <option key={p} value={p}>
                              {SCHOOL_PERIOD_LABELS[p]}
                            </option>
                          ))}
                        </select>
                      </label>
                      <div className="col-span-2 flex gap-2">
                        <button type="submit" className="btn-primary flex-1">
                          Salva
                        </button>
                        <button type="button" onClick={() => setEditingId(null)} className="btn-ghost">
                          Annulla
                        </button>
                      </div>
                    </form>
                  </li>
                );
              }
              return (
                <li
                  key={grade.id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.04] px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-[15px] text-white">
                      <span className="serif text-xl font-semibold text-cyan-300">{formatGrade(grade.value)}</span>{' '}
                      <span className="capitalize text-white/85">{grade.type}</span>
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      {formatDate(grade.date)} · {SCHOOL_PERIOD_SHORT_LABELS[period]}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => startEdit(grade)}
                      aria-label={`Modifica voto del ${formatDate(grade.date)}`}
                      className={cn(
                        'rounded-full p-2 text-muted transition-colors hover:bg-white/10 hover:text-white',
                      )}
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => db.grades.delete(grade.id)}
                      aria-label={`Elimina voto del ${formatDate(grade.date)}`}
                      className="rounded-full p-2 text-muted transition-colors hover:bg-white/10 hover:text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}
