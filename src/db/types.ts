/** Tipi del database locale MYLIFE (IndexedDB tramite Dexie).
 * Relazioni principali (documentate anche nel README):
 * - settings            chiave/valore per preferenze e profilo.
 * - habits              1 → N dailyRecords (dailyRecords.habitId).
 * - goals               1 → N projects (projects.goalId).
 *                       1 → N dailyRecords (dailyRecords.goalId).
 *                       1 → N subGoals (goal.subGoals).
 * - projects            1 → N dailyRecords (dailyRecords.projectId).
 *                       1 → N tasks (project.tasks).
 *                       1 → N timeEntries (project.timeEntries).
 * - dailyRecords        log giornaliero; collega date, abitudini, obiettivi e progetti.
 * - school              registro autonomo (corsi, esami, compiti, sessioni di studio).
 * - fitness             registro autonomo (allenamenti, misurazioni, esercizi).
 * - learning            registro autonomo (libri, corsi, risorse).
 *
 * I riferimenti (habitId, goalId, projectId) sono logici: Dexie non applica
 * vincoli di integrità referenziale, quindi le query gestiscono i record orfani.
 */

/** Data locale in formato YYYY-MM-DD. */
export type ISODate = string;

/** Timestamp ISO 8601 (es. 2026-12-21T09:30:00.000Z). */
export type Timestamp = string;

/** Aree della vita a cui un obiettivo o un'abitudine può appartenere. */
export type LifeArea = 'habits' | 'fitness' | 'school' | 'learning' | 'projects';

/** Gruppi muscolari per esercizi. */
export type MuscleGroup = 'chest' | 'back' | 'legs' | 'shoulders' | 'arms' | 'core' | 'cardio' | 'other';

/** Tipi di attrezzatura. */
export type EquipmentType = 'barbell' | 'dumbbell' | 'machine' | 'cable' | 'bodyweight' | 'kettlebell' | 'band' | 'other';

/** Unità di peso. */
export type WeightUnit = 'kg' | 'lb';

/** Difficoltà percepita. */
export type DifficultyLevel = 'easy' | 'medium' | 'hard';

/** Impostazione chiave/valore (profilo, preferenze). */
export interface SettingRecord {
  key: string;
  value: unknown;
  updatedAt: Timestamp;
}

/** Motivo per cui un'abitudine è stata saltata. */
export type SkipReason = 'too_tired' | 'busy' | 'forgot' | 'other' | undefined;

/** Abitudine ricorrente. `schedule` usa giorni ISO: 1 = lunedì ... 7 = domenica. */
export interface Habit {
  id: string;
  name: string;
  description?: string;
  schedule: number[];
  area: LifeArea;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  archivedAt?: Timestamp;
  /** Giorni in cui l'abitudine è stata completata (ISO date string). */
  completedDates: ISODate[];
  /** Motivi di skip per giorno. */
  skipReasons: Record<ISODate, SkipReason>;
  /** Punti assegnati a ogni completamento (predefinito 12). */
  points?: number;
  /** Se presente, l'abitudine va fatta N volte a settimana (regola flessibile). */
  perWeek?: number;
  /** Colore dell'icona nell'interfaccia. */
  color?: string;
  /** Chiave icona (per ora solo decorativa). */
  icon?: string;
}

/** Voce del registro giornaliero.
 * - kind 'habit':  value = 1 se completata, 0 se saltata.
 * - kind 'goal': value = avanzamento registrato (numero libero).
 * - kind 'project': value = avanzamento registrato (numero libero).
 * - kind 'note': value = 0, solo testo.
 */
export interface DailyRecord {
  id: string;
  date: ISODate;
  kind: 'habit' | 'goal' | 'project' | 'note';
  habitId?: string;
  goalId?: string;
  projectId?: string;
  value: number;
  note?: string;
  createdAt: Timestamp;
}

/** Sotto-obiettivo di un obiettivo principale. */
export interface SubGoal {
  id: string;
  title: string;
  description?: string;
  area: LifeArea;
  status: 'pending' | 'inProgress' | 'completed';
  targetDate?: ISODate;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

/** Obiettivo principale con sottostruttura opzionale. */
export interface Goal {
  id: string;
  title: string;
  description?: string;
  area: LifeArea;
  horizon: 'weekly' | 'monthly' | 'quarterly' | 'yearly';
  status: 'active' | 'completed' | 'paused' | 'archived';
  targetDate?: ISODate;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  completedAt?: Timestamp;
  /** Sotto-obiettivi associati a questo obiettivo. */
  subGoals?: SubGoal[];
}

/** Attività di un progetto. */
export interface ProjectTask {
  id: string;
  title: string;
  description?: string;
  status: 'pending' | 'inProgress' | 'completed';
  dueDate?: ISODate;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

/** Registrazione del tempo dedicato a un progetto. */
export interface TimeEntry {
  id: string;
  date: ISODate;
  durationMin: number;
  note?: string;
  createdAt: Timestamp;
}

/** Progetto con attività e registrazioni tempo opzionali. */
export interface Project {
  id: string;
  name: string;
  description?: string;
  status: 'idea' | 'active' | 'paused' | 'completed' | 'archived';
  goalId?: string;
  dueDate?: ISODate;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  completedAt?: Timestamp;
  /** Attività associate al progetto. */
  tasks?: ProjectTask[];
  /** Registrazioni del tempo dedicato. */
  timeEntries?: TimeEntry[];
  /** Cronologia eventi/progressi. */
  history?: ProgressEvent[];
}

/** Evento di progresso o storia del progetto. */
export interface ProgressEvent {
  id: string;
  date: ISODate;
  type: 'taskCompleted' | 'timeLogged' | 'statusChanged' | 'noteAdded';
  title: string;
  description?: string;
  createdAt: Timestamp;
}

/** Record del riepilogo giornaliero (non memorizzato in DB, calcolato). */
export interface DailySummary {
  date: ISODate;
  habitsCompleted: number;
  habitsSkipped: number;
  habitsTotal: number;
  goalsProgress: number;
  projectsProgress: number;
}

export type ThemePreference = 'light' | 'dark' | 'system';

/** Record autonomo per misurazioni corporee. */
export interface FitnessEntry {
  id: string;
  date: string;
  kind: 'workout' | 'cardio' | 'measurement' | 'other';
  title: string;
  durationMin?: number;
  metrics?: Record<string, number>;
  notes?: string;
  createdAt: string;
}

/** Record autonomo per scuola. */
export interface SchoolRecord {
  id: string;
  title: string;
  kind: 'course' | 'exam' | 'assignment' | 'studySession';
  subject?: string;
  status: 'planned' | 'inProgress' | 'done';
  dueAt?: string;
  grade?: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

/** Esercizio nell'archivio. */
export interface Exercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  equipment: EquipmentType;
  notes?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

/** Nuova struttura fitness per Workout, Exercise, Series. */

/** Singola serie di esercizi all'interno di un workout. */
export interface WorkoutSet {
  id: string;
  reps: number;
  weight: number;
  weightUnit: WeightUnit;
  notes?: string;
}

/** Esercizio associato a una sessione di workout. */
export interface WorkoutExercise {
  id: string;
  exerciseId: string;
  exerciseName: string;
  muscleGroup: MuscleGroup;
  equipment: EquipmentType;
  order: number;
  sets: WorkoutSet[];
}

/** Sessione di allenamento completa. */
export interface Workout {
  id: string;
  title: string;
  date: ISODate;
  durationMin?: number;
  rpe?: number;
  difficulty?: DifficultyLevel;
  notes?: string;
  exercises: WorkoutExercise[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
  completedAt?: Timestamp;
}

/** Item di apprendimento autonomo. */
export interface LearningItem {
  id: string;
  title: string;
  kind: 'book' | 'course' | 'article' | 'video' | 'other';
  status: 'planned' | 'inProgress' | 'completed';
  url?: string;
  progress: number;
  notes?: string;
  startedAt?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
  color?: string;
  category?: string;
}