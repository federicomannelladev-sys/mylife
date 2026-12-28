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
  order: number;
  updatedAt: Timestamp;
}

const NOW: Timestamp = new Date().toISOString();

const annual = (
  order: number,
  title: string,
  target: number,
  unit: string,
): YearGoal => ({
  id: `annuale-${String(order).padStart(2, '0')}`,
  kind: 'annual',
  title,
  current: 0,
  target,
  unit,
  done: false,
  order,
  updatedAt: NOW,
});

const MONTHS: { month: string; title: string }[] = [
  { month: 'Gennaio', title: "Scegliere 3 priorità per l'anno e costruire una routine settimanale che regge" },
  { month: 'Febbraio', title: "Allenare una sola abilità ogni giorno (l'inglese) e chiedere a una persona esperta un parere specifico" },
  { month: 'Marzo', title: 'Presentare MyLIFE in classe' },
  { month: 'Aprile', title: 'Trovare un problema da risolvere e intervistare 5 compagni' },
  { month: 'Maggio', title: "Definire l'offerta e mostrarla a 10 compagni" },
  { month: 'Giugno', title: 'Rivedere i primi 5 mesi con onestà e togliere un impegno che non serve' },
  { month: 'Luglio', title: 'Riallacciare con 3 persone care e tempo di qualità ogni settimana con qualcuno' },
  { month: 'Agosto', title: 'Portfolio con 3 esempi e bio aggiornata' },
  { month: 'Settembre', title: 'Checklist per un compito ricorrente e due sessioni di lavoro concentrate a settimana' },
  { month: 'Ottobre', title: 'Proporre una collaborazione con un beneficio chiaro' },
  { month: 'Novembre', title: 'Ringraziare 3 persone che mi hanno aiutato e scrivere 10 cose imparate' },
  { month: 'Dicembre', title: 'Rivedere gli obiettivi, registrare i progressi e fissare 3 priorità per il 2028' },
];

/** Obiettivi 2027 predefiniti: 12 annuali e 12 mensili. */
export const YEAR_GOALS_2027: YearGoal[] = [
  annual(1, 'Media più alta di sempre, nessuna materia sotto 6 — tutto l’anno', 12, 'mesi'),
  annual(2, 'REGOLITE: 1.000 iscritti entro giugno', 1000, 'iscritti'),
  annual(3, '365 Short pubblicati nell’anno', 365, 'short'),
  annual(4, 'Primo euro guadagnato online', 1, 'euro'),
  annual(5, 'Un’app o un gioco pubblicato con almeno 20 utenti veri', 20, 'utenti'),
  annual(6, '24 libri letti', 24, 'libri'),
  annual(7, '40 settimane su 52 con almeno 3 allenamenti', 40, 'settimane'),
  annual(8, 'Inglese: 15 minuti al giorno', 365, 'giorni'),
  annual(9, 'Regalo per i miei genitori con i miei soldi', 1, 'fatto'),
  annual(10, 'Viaggio di 2 giorni in moto con gli amici', 1, 'fatto'),
  annual(11, '2-3 amici veri', 3, 'amici'),
  annual(12, 'Una conversazione difficile affrontata', 1, 'fatto'),
  ...MONTHS.map((m, i) => ({
    id: `mese-${String(i + 1).padStart(2, '0')}`,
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
