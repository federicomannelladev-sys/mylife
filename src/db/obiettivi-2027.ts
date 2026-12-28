import type { Timestamp } from './types';

/** Tipo di obiettivo 2027: annuale (con valore attuale) o mensile (casella da spuntare). */
export type YearGoalKind = 'annual' | 'monthly';

/** Obiettivo della sezione "Obiettivi 2027". */
export interface YearGoal {
  id: string;
  kind: YearGoalKind;
  title: string;
  /** Nome del mese (solo per gli obiettivi mensili). */
  month?: string;
  /** Valore attuale (per i mensili: 0 o 1). */
  current: number;
  /** Valore obiettivo (per i mensili: 1). */
  target: number;
  /** Unità di misura mostrata accanto ai numeri (es. "libri"). */
  unit: string;
  /** Spuntato per gli obiettivi mensili; true anche se un annuale arriva al target. */
  done: boolean;
  /** Obiettivo annuale senza numero: si segna solo con una casella da spuntare. */
  checkbox?: boolean;
  order: number;
  updatedAt: Timestamp;
}

const NOW: Timestamp = new Date().toISOString();

/** Gli id restano stabili anche quando cambia il numero mostrato (order). */
const annual = (
  id: string,
  order: number,
  title: string,
  target: number,
  unit: string,
  checkbox = false,
): YearGoal => ({
  id,
  kind: 'annual',
  title,
  current: 0,
  target,
  unit,
  done: false,
  ...(checkbox ? { checkbox: true } : {}),
  order,
  updatedAt: NOW,
});

/** I dodici mesi in ordine cronologico. */
export const MONTH_NAMES: readonly string[] = [
  'Gennaio',
  'Febbraio',
  'Marzo',
  'Aprile',
  'Maggio',
  'Giugno',
  'Luglio',
  'Agosto',
  'Settembre',
  'Ottobre',
  'Novembre',
  'Dicembre',
];

/** Posizione del mese nell'anno (0 = gennaio; 12 = mese sconosciuto, in fondo). */
export function monthIndex(month?: string): number {
  const index = MONTH_NAMES.indexOf(month ?? '');
  return index === -1 ? MONTH_NAMES.length : index;
}

/** True se l'obiettivo annuale si segna solo con una casella (senza numero). */
export function isCheckGoal(
  goal: Pick<YearGoal, 'kind' | 'checkbox' | 'target' | 'unit'>,
): boolean {
  if (goal.kind !== 'annual') return false;
  return goal.checkbox === true || (goal.target === 1 && goal.unit === 'fatto');
}

/** Valore attuale valido dopo un cambio di obiettivo: non supera il nuovo target. */
export function clampCurrent(current: number, target: number): number {
  if (!Number.isFinite(current)) return 0;
  return Math.max(0, Math.min(current, target));
}

/** Ordina gli obiettivi annuali per numero e quelli mensili per mese, poi per ordine di inserimento. */
export function sortYearGoals(goals: YearGoal[]): YearGoal[] {
  return [...goals].sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === 'annual' ? -1 : 1;
    if (a.kind === 'monthly') {
      const monthDiff = monthIndex(a.month) - monthIndex(b.month);
      if (monthDiff !== 0) return monthDiff;
    }
    return a.order - b.order;
  });
}

const MONTHS: { id: string; month: string; title: string }[] = [
  { id: 'mese-01', month: 'Gennaio', title: "Scegliere 3 priorità per l'anno e costruire una routine settimanale che regge" },
  { id: 'mese-02', month: 'Febbraio', title: "Allenare una sola abilità ogni giorno (l'inglese) e chiedere a una persona esperta un parere specifico" },
  { id: 'mese-06', month: 'Giugno', title: 'Rivedere i primi 5 mesi con onestà e togliere un impegno che non serve' },
  { id: 'mese-07', month: 'Luglio', title: 'Riallacciare con 3 persone care e tempo di qualità ogni settimana con qualcuno' },
  { id: 'mese-08', month: 'Agosto', title: 'Portfolio con 3 esempi e bio aggiornata' },
  { id: 'mese-09', month: 'Settembre', title: 'Checklist per un compito ricorrente e due sessioni di lavoro concentrate a settimana' },
  { id: 'mese-10', month: 'Ottobre', title: 'Proporre una collaborazione con un beneficio chiaro' },
  { id: 'mese-11', month: 'Novembre', title: 'Ringraziare 3 persone che mi hanno aiutato e scrivere 10 cose imparate' },
  { id: 'mese-12', month: 'Dicembre', title: 'Rivedere gli obiettivi, registrare i progressi e fissare 3 priorità per il 2028' },
];

/** Id degli obiettivi eliminati dalla sezione (usati dalla migrazione del database). */
export const REMOVED_YEAR_GOAL_IDS: readonly string[] = [
  'annuale-05',
  'mese-03',
  'mese-04',
  'mese-05',
];

/** Obiettivi 2027 predefiniti: 11 annuali e 9 mensili. */
export const YEAR_GOALS_2027: YearGoal[] = [
  annual('annuale-01', 1, 'Media più alta di sempre, nessuna materia sotto 6 — tutto l’anno', 12, 'mesi'),
  annual('annuale-02', 2, 'REGOLITE: 1.000 iscritti entro giugno', 1000, 'iscritti'),
  annual('annuale-03', 3, '365 Short pubblicati nell’anno', 365, 'short'),
  annual('annuale-04', 4, 'Primo euro guadagnato online', 1, 'euro'),
  annual('annuale-06', 5, '24 libri letti', 24, 'libri'),
  annual('annuale-07', 6, '40 settimane su 52 con almeno 3 allenamenti', 40, 'settimane'),
  annual('annuale-08', 7, 'Inglese: 15 minuti al giorno', 365, 'giorni'),
  annual('annuale-09', 8, 'Regalo per i miei genitori con i miei soldi', 1, 'fatto', true),
  annual('annuale-10', 9, 'Viaggio di 2 giorni in moto con gli amici', 1, 'fatto', true),
  annual('annuale-11', 10, '2-3 amici veri', 3, 'amici'),
  annual('annuale-12', 11, 'Una conversazione difficile affrontata', 1, 'fatto', true),
  ...MONTHS.map((m, i) => ({
    id: m.id,
    kind: 'monthly' as const,
    month: m.month,
    title: m.title,
    current: 0,
    target: 1,
    unit: '',
    done: false,
    order: i + 1,
    updatedAt: NOW,
  })),
];
