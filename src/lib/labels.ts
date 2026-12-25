import type { Goal, Project } from '../db/types';

export const GOAL_HORIZON_LABELS: Record<Goal['horizon'], string> = {
  weekly: 'Settimanale',
  monthly: 'Mensile',
  quarterly: 'Trimestrale',
  yearly: 'Annuale',
};

export const GOAL_STATUS_LABELS: Record<Goal['status'], string> = {
  active: 'Attivo',
  completed: 'Completato',
  paused: 'In pausa',
  archived: 'Archiviato',
};

export const PROJECT_STATUS_LABELS: Record<Project['status'], string> = {
  idea: 'Idea',
  active: 'In corso',
  paused: 'In pausa',
  completed: 'Completato',
  archived: 'Archiviato',
};

/** Etichetta breve del giorno della settimana ISO (1 = lunedì ... 7 = domenica). */
export const ISO_WEEKDAY_LABELS: Record<number, string> = {
  1: 'Lun',
  2: 'Mar',
  3: 'Mer',
  4: 'Gio',
  5: 'Ven',
  6: 'Sab',
  7: 'Dom',
};
