import Dexie, { type Table } from 'dexie';
import type {
  DailyRecord,
  Exercise,
  FitnessEntry,
  Goal,
  Habit,
  LearningItem,
  Project,
  SchoolRecord,
  SettingRecord,
  Workout,
  WorkoutExercise,
  WorkoutSet,
} from './types';
import type {
  DayTask,
  DiaryEntry,
  Exam,
  Grade,
  Plan,
  StudySession,
  Subject,
  Target,
  TrainingSession,
} from './nuovi-tipi';
import type { YearGoal } from './obiettivi-2027';
import { YEAR_GOALS_2027, REMOVED_YEAR_GOAL_IDS } from './obiettivi-2027';
import { normalizePeriod } from '../lib/stats';

export const DB_NAME = 'mylife';

/** Database locale MYLIFE.
 * Lo schema è versionato: ogni modifica futura aggiunge `this.version(n).stores({...})`.
 * Version 3: esercizi/workout (legacy).
 * Version 4: tabelle della release 2027 (scuola, fitness, obiettivi, progetti, diario, task).
 * Version 5: periodo scolastico su voti e verifiche (dati vecchi assegnati dalla data).
 * Version 6: obiettivi 2027 (annuali e mensili).
 * Version 7: obiettivi 2027 aggiornati (tolti 1 annuale e 3 mesi, ordini rinumerati).
 * Le tabelle legacy restano intatte per non perdere dati già salvati.
 */
export class MyLifeDatabase extends Dexie {
  settings!: Table<SettingRecord, string>;
  habits!: Table<Habit, string>;
  dailyRecords!: Table<DailyRecord, string>;
  goals!: Table<Goal, string>;
  projects!: Table<Project, string>;
  school!: Table<SchoolRecord, string>;
  fitness!: Table<FitnessEntry, string>;
  exercises!: Table<Exercise, string>;
  workouts!: Table<Workout, string>;
  workoutExercises!: Table<WorkoutExercise, string>;
  workoutSets!: Table<WorkoutSet, string>;
  learning!: Table<LearningItem, string>;

  // Release 2027
  subjects!: Table<Subject, string>;
  grades!: Table<Grade, string>;
  exams!: Table<Exam, string>;
  sessions!: Table<TrainingSession, string>;
  targets!: Table<Target, string>;
  plans!: Table<Plan, string>;
  diary!: Table<DiaryEntry, string>;
  tasks!: Table<DayTask, string>;
  yearGoals!: Table<YearGoal, string>;
  studySessions!: Table<StudySession, string>;

  constructor(name: string = DB_NAME) {
    super(name);
    this.version(3).stores({
      settings: 'key, updatedAt',
      habits: 'id, area, createdAt, archivedAt',
      dailyRecords: 'id, date, kind, habitId, goalId, projectId, [date+kind]',
      goals: 'id, status, horizon, area, targetDate, createdAt, subGoals',
      projects: 'id, status, goalId, dueDate, createdAt, tasks, timeEntries',
      school: 'id, kind, status, subject, dueAt',
      fitness: 'id, date, kind, [date+kind]',
      exercises: 'id, name, muscleGroup, equipment, createdAt',
      workoutExercises: 'id, exerciseId, order, [date+exerciseId]',
      workouts: 'id, date, title, durationMin, rpe, difficulty, notes, createdAt, updatedAt, completedAt',
      workoutSets: 'id, workoutExerciseId, reps, weight, weightUnit',
      learning: 'id, kind, status, updatedAt',
    });
    this.version(4).stores({
      subjects: 'id, name, createdAt',
      grades: 'id, subjectId, type, date, createdAt',
      exams: 'id, subjectId, dueDate, createdAt',
      sessions: 'id, date, kind, createdAt',
      targets: 'id, createdAt',
      plans: 'id, goalId, dueDate, createdAt',
      diary: 'id, date',
      tasks: 'id, date, done, createdAt',
    });
    this.version(5)
      .stores({
        grades: 'id, subjectId, type, period, date, createdAt',
        exams: 'id, subjectId, period, dueDate, createdAt',
      })
      .upgrade(async (tx) => {
        await tx
          .table('grades')
          .toCollection()
          .modify((grade: { date?: string; period?: unknown }) => {
            grade.period = normalizePeriod(grade.period, grade.date ?? '');
          });
        await tx
          .table('exams')
          .toCollection()
          .modify((exam: { dueDate?: string; period?: unknown }) => {
            exam.period = normalizePeriod(exam.period, exam.dueDate ?? '');
          });
      });
    this.version(6).stores({
      yearGoals: 'id, kind, order',
    });
    this.version(7)
      .stores({
        yearGoals: 'id, kind, order',
      })
      .upgrade(async (tx) => {
        const table = tx.table('yearGoals');
        await table.bulkDelete([...REMOVED_YEAR_GOAL_IDS]);
        const rows = (await table.toArray()) as YearGoal[];
        for (const row of rows) {
          const def = YEAR_GOALS_2027.find((g) => g.id === row.id);
          if (!def) {
            await table.delete(row.id);
            continue;
          }
          if (row.order !== def.order || row.kind !== def.kind || row.month !== def.month) {
            await table.update(row.id, { order: def.order, kind: def.kind, month: def.month });
          }
        }
      });
    this.version(8).stores({
      studySessions: 'id, date, subjectId, createdAt',
    });
  }
}

/** Istanza unica usata dall'app. */
export const db = new MyLifeDatabase();

/** Apre il database (crea lo schema se non esiste). */
export async function initializeDatabase(): Promise<void> {
  if (db.isOpen()) return;
  await db.open();
}
