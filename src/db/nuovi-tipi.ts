import type { ISODate, Timestamp } from './types';

/** Materia scolastica (nome libero, colore per grafici). */
export interface Subject {
  id: string;
  name: string;
  color: string;
  createdAt: Timestamp;
}

export type GradeType = 'scritto' | 'orale' | 'verifica';

/** Periodo scolastico: primo trimestre (set-dic) o secondo pentamestre (gen-in poi). */
export type SchoolPeriod = 'trimestre' | 'pentamestre';

export const SCHOOL_PERIODS: readonly SchoolPeriod[] = ['trimestre', 'pentamestre'];

export const SCHOOL_PERIOD_LABELS: Record<SchoolPeriod, string> = {
  trimestre: 'Primo trimestre',
  pentamestre: 'Secondo pentamestre',
};

export const SCHOOL_PERIOD_SHORT_LABELS: Record<SchoolPeriod, string> = {
  trimestre: '1° trimestre',
  pentamestre: '2° pentamestre',
};

/** Voto in decimi. Nessun peso: ogni voto vale uguale. */
export interface Grade {
  id: string;
  subjectId: string;
  value: number;
  type: GradeType;
  period: SchoolPeriod;
  date: ISODate;
  createdAt: Timestamp;
}

/** Verifica o interrogazione in programma. */
export interface Exam {
  id: string;
  subjectId: string;
  title: string;
  period: SchoolPeriod;
  dueDate: ISODate;
  /** Orario dell'evento (facoltativo, HH:MM). */
  time?: string;
  createdAt: Timestamp;
}

export type WorkoutKind = 'Palestra' | 'Corsa' | 'Calisthenics' | 'Casa' | 'Bici' | 'Altro';

/** Allenamento registrato (inserimento manuale o import CSV). */
export interface TrainingSession {
  id: string;
  date: ISODate;
  kind: WorkoutKind;
  durationMin: number;
  /** Difficoltà percepita (facoltativa). */
  difficulty?: 'easy' | 'medium' | 'hard';
  /** Calorie bruciate, solo se inserite a mano (facoltative). */
  kcal?: number;
  /** Note facoltative. */
  notes?: string;
  createdAt: Timestamp;
}

/** Sessione di studio registrata (timer o inserimento manuale). */
export interface StudySession {
  id: string;
  date: ISODate;
  subjectId?: string;
  minutes: number;
  createdAt: Timestamp;
}

/** Obiettivo con avanzamento manuale 0-100. */
export interface Target {
  id: string;
  title: string;
  progress: number;
  color: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

/** Passo o attività di un progetto. */
export interface ProjectStep {
  id: string;
  title: string;
  done: boolean;
}

/** Progetto con avanzamento, scadenza e collegamento opzionale a un obiettivo. */
export interface Plan {
  id: string;
  title: string;
  progress: number;
  dueDate?: ISODate;
  goalId?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  /** Immagine di copertina (URL) facoltativa. */
  image?: string;
  /** Passi del progetto: se ci sono, l'avanzamento si calcola da questi. */
  steps?: ProjectStep[];
}

/** Voce di diario: una al giorno. */
export interface DiaryEntry {
  id: string;
  date: ISODate;
  text: string;
  mood: 1 | 2 | 3 | 4 | 5;
  energy: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

/** Task della giornata (generale o con orario). */
export interface DayTask {
  id: string;
  date: ISODate;
  title: string;
  time?: string;
  done: boolean;
  createdAt: Timestamp;
}

export const ACCENT_COLORS: readonly string[] = [
  '#a78bfa',
  '#22d3ee',
  '#f472b6',
  '#34d399',
  '#fbbf24',
  '#60a5fa',
];
