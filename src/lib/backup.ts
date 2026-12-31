import { db } from '../db';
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
} from '../db/types';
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
} from '../db/nuovi-tipi';
import type { YearGoal } from '../db/obiettivi-2027';
import { normalizePeriod } from './stats';

/** Versione del formato di esportazione. */
export const BACKUP_FORMAT_VERSION = 1;

export interface BackupData {
  settings: SettingRecord[];
  habits: Habit[];
  dailyRecords: DailyRecord[];
  goals: Goal[];
  projects: Project[];
  school: SchoolRecord[];
  fitness: FitnessEntry[];
  learning: LearningItem[];
  exercises: Exercise[];
  workouts: Workout[];
  // Release 2027 (opzionali nei backup vecchi)
  subjects?: Subject[];
  grades?: Grade[];
  exams?: Exam[];
  sessions?: TrainingSession[];
  targets?: Target[];
  plans?: Plan[];
  diary?: DiaryEntry[];
  tasks?: DayTask[];
  yearGoals?: YearGoal[];
  studySessions?: StudySession[];
}

export interface BackupFile {
  formatVersion: number;
  exportedAt: string;
  data: BackupData;
}

export interface BackupSummary {
  settings: number;
  habits: number;
  dailyRecords: number;
  goals: number;
  projects: number;
  school: number;
  fitness: number;
  learning: number;
  exercises: number;
  workouts: number;
  subjects: number;
  grades: number;
  exams: number;
  sessions: number;
  targets: number;
  plans: number;
  diary: number;
  tasks: number;
  yearGoals: number;
  studySessions: number;
  totalRecords: number;
}

const LEGACY_KEYS: (keyof BackupData)[] = [
  'settings',
  'habits',
  'dailyRecords',
  'goals',
  'projects',
  'school',
  'fitness',
  'learning',
  'exercises',
  'workouts',
];

const NEW_KEYS: (keyof BackupData)[] = [
  'subjects',
  'grades',
  'exams',
  'sessions',
  'targets',
  'plans',
  'diary',
  'tasks',
  'yearGoals',
  'studySessions',
];

/** Esporta tutte le tabelle del database in un oggetto BackupFile. */
export async function exportDatabase(): Promise<BackupFile> {
  const [
    settings,
    habits,
    dailyRecords,
    goals,
    projects,
    school,
    fitness,
    learning,
    exercises,
    workouts,
    subjects,
    grades,
    exams,
    sessions,
    targets,
    plans,
    diary,
    tasks,
    yearGoals,
    studySessions,
  ] = await Promise.all([
    db.settings.toArray(),
    db.habits.toArray(),
    db.dailyRecords.toArray(),
    db.goals.toArray(),
    db.projects.toArray(),
    db.school.toArray(),
    db.fitness.toArray(),
    db.learning.toArray(),
    db.exercises.toArray(),
    db.workouts.toArray(),
    db.subjects.toArray(),
    db.grades.toArray(),
    db.exams.toArray(),
    db.sessions.toArray(),
    db.targets.toArray(),
    db.plans.toArray(),
    db.diary.toArray(),
    db.tasks.toArray(),
    db.yearGoals.toArray(),
    db.studySessions.toArray(),
  ]);

  return {
    formatVersion: BACKUP_FORMAT_VERSION,
    exportedAt: new Date().toISOString(),
    data: {
      settings,
      habits,
      dailyRecords,
      goals,
      projects,
      school,
      fitness,
      learning,
      exercises,
      workouts,
      subjects,
      grades,
      exams,
      sessions,
      targets,
      plans,
      diary,
      tasks,
      yearGoals,
      studySessions,
    },
  };
}

/** Converte un BackupFile in stringa JSON scaricabile. */
export function serializeBackup(backup: BackupFile): string {
  return JSON.stringify(backup, null, 2);
}

/** Valida la struttura di un oggetto sconosciuto e restituisce un BackupFile tipizzato. */
export function validateBackup(raw: unknown): BackupFile {
  if (typeof raw !== 'object' || raw === null) {
    throw new Error('Il file non contiene un oggetto JSON valido.');
  }

  const obj = raw as Record<string, unknown>;

  if (typeof obj.formatVersion !== 'number') {
    throw new Error('Campo "formatVersion" mancante o non numerico.');
  }

  if (obj.formatVersion !== BACKUP_FORMAT_VERSION) {
    throw new Error(
      `Versione formato non supportata: ${obj.formatVersion} (attesa ${BACKUP_FORMAT_VERSION}).`,
    );
  }

  if (typeof obj.exportedAt !== 'string') {
    throw new Error('Campo "exportedAt" mancante o non testuale.');
  }

  if (typeof obj.data !== 'object' || obj.data === null) {
    throw new Error('Campo "data" mancante o non valido.');
  }

  const data = obj.data as Record<string, unknown>;

  for (const key of LEGACY_KEYS) {
    if (!Array.isArray(data[key])) {
      throw new Error(`Campo "data.${key}" mancante o non è un array.`);
    }
  }
  for (const key of NEW_KEYS) {
    if (data[key] !== undefined && !Array.isArray(data[key])) {
      throw new Error(`Campo "data.${key}" non è un array.`);
    }
  }

  return {
    formatVersion: obj.formatVersion,
    exportedAt: obj.exportedAt,
    data: {
      settings: data.settings as SettingRecord[],
      habits: data.habits as Habit[],
      dailyRecords: data.dailyRecords as DailyRecord[],
      goals: data.goals as Goal[],
      projects: data.projects as Project[],
      school: data.school as SchoolRecord[],
      fitness: data.fitness as FitnessEntry[],
      learning: data.learning as LearningItem[],
      exercises: data.exercises as Exercise[],
      workouts: data.workouts as Workout[],
      subjects: (data.subjects as Subject[] | undefined) ?? [],
      grades: (data.grades as Grade[] | undefined) ?? [],
      exams: (data.exams as Exam[] | undefined) ?? [],
      sessions: (data.sessions as TrainingSession[] | undefined) ?? [],
      targets: (data.targets as Target[] | undefined) ?? [],
      plans: (data.plans as Plan[] | undefined) ?? [],
      diary: (data.diary as DiaryEntry[] | undefined) ?? [],
      tasks: (data.tasks as DayTask[] | undefined) ?? [],
      yearGoals: (data.yearGoals as YearGoal[] | undefined) ?? [],
      studySessions: (data.studySessions as StudySession[] | undefined) ?? [],
    },
  };
}

/** Calcola il riepilogo dei dati presenti in un backup. */
export function summarizeBackup(backup: BackupFile): BackupSummary {
  const d = backup.data;
  const counts = {
    settings: d.settings.length,
    habits: d.habits.length,
    dailyRecords: d.dailyRecords.length,
    goals: d.goals.length,
    projects: d.projects.length,
    school: d.school.length,
    fitness: d.fitness.length,
    learning: d.learning.length,
    exercises: d.exercises.length,
    workouts: d.workouts.length,
    subjects: (d.subjects ?? []).length,
    grades: (d.grades ?? []).length,
    exams: (d.exams ?? []).length,
    sessions: (d.sessions ?? []).length,
    targets: (d.targets ?? []).length,
    plans: (d.plans ?? []).length,
    diary: (d.diary ?? []).length,
    tasks: (d.tasks ?? []).length,
    yearGoals: (d.yearGoals ?? []).length,
    studySessions: (d.studySessions ?? []).length,
  };
  return {
    ...counts,
    totalRecords: Object.values(counts).reduce((sum, n) => sum + n, 0),
  };
}

/** Importa un backup validato nel database, sostituendo tutti i dati esistenti. */
export async function importDatabase(backup: BackupFile): Promise<void> {
  const d = backup.data;
  const tables = [
    db.settings,
    db.habits,
    db.dailyRecords,
    db.goals,
    db.projects,
    db.school,
    db.fitness,
    db.learning,
    db.exercises,
    db.workouts,
    db.subjects,
    db.grades,
    db.exams,
    db.sessions,
    db.targets,
    db.plans,
    db.diary,
    db.tasks,
    db.yearGoals,
    db.studySessions,
  ];

  await db.transaction('rw', tables, async () => {
    await Promise.all(tables.map((table) => table.clear()));

    const put = async <T>(table: { bulkPut(items: T[]): Promise<unknown> }, items: T[]) => {
      if (items.length > 0) await table.bulkPut(items);
    };
    await put(db.settings, d.settings);
    await put(db.habits, d.habits);
    await put(db.dailyRecords, d.dailyRecords);
    await put(db.goals, d.goals);
    await put(db.projects, d.projects);
    await put(db.school, d.school);
    await put(db.fitness, d.fitness);
    await put(db.learning, d.learning);
    await put(db.exercises, d.exercises);
    await put(db.workouts, d.workouts);
    await put(db.subjects, d.subjects ?? []);
    // Backup vecchi: assegna il periodo mancante in base alla data.
    await put(
      db.grades,
      (d.grades ?? []).map((g) => ({ ...g, period: normalizePeriod(g.period, g.date) })),
    );
    await put(
      db.exams,
      (d.exams ?? []).map((e) => ({ ...e, period: normalizePeriod(e.period, e.dueDate) })),
    );
    await put(db.sessions, d.sessions ?? []);
    await put(db.targets, d.targets ?? []);
    await put(db.plans, d.plans ?? []);
    await put(db.diary, d.diary ?? []);
    await put(db.tasks, d.tasks ?? []);
    await put(db.yearGoals, d.yearGoals ?? []);
    await put(db.studySessions, d.studySessions ?? []);
  });
}

/** Scarica un file JSON nel browser. */
export function downloadJson(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
