# MyLIFE

App personale per abitudini, fitness, scuola, apprendimento, progetti e analisi. Funziona offline (PWA installabile), i dati restano in locale (IndexedDB tramite Dexie) e si possono esportare/importare come backup JSON.

## Sezioni

- **Home** (`/`): saluto, quattro card di oggi (Abitudini, Allenamento, Studio, Energia), "La tua giornata", "Focus di oggi", "Statistiche rapide" a 7 giorni. Sotto: "Aggiungi in fretta" dalle frasi, "Giorni senza" e i 365 puntini dell'anno.
- **Abitudini** (`/abitudini`): aggiungi, modifica ed elimina abitudini (ogni giorno con punti oppure N volte a settimana), spunta giornaliera, streak, storico, calendario del mese, andamento 1M/3M/1Y.
- **Fitness** (`/fitness`): riepilogo di oggi (minuti, kcal, durata, difficoltà), grafico settimanale, obiettivi modificabili, elenco allenamenti con modifica/eliminazione, import/export CSV.
- **Scuola** (`/scuola`): materie, voti in decimi senza peso, medie a due decimali, trimestri/pentamestre, grafico andamento, calendario, eventi di oggi, debiti e verifiche, "Aggiungi in fretta" («Chimica 8», «verifica storia entro il 6»), studio di oggi con timer.
- **Apprendimento** (`/apprendimento`): corsi, libri, video e articoli con percentuale di avanzamento.
- **Progetti** (`/progetti`): card con copertina, nome, percentuale e attività (step) con spunta; scadenze.
- **AI Analyst** (`/ai-analyst`): riepilogo settimanale con anello, grafico, tre insight e un suggerimento. Tutto calcolato dai dati locali, nessun servizio esterno.
- **Oggi** (`/oggi`), **Obiettivi** (`/obiettivi`), **Diario** (`/diario`): agenda con orari, anello percentuale giornaliera, obiettivi annuali e mensili 2027, diario.
- **Impostazioni** (`/impostazioni`): tema chiaro/scuro/auto, colore principale, sfondo, profilo, backup JSON (esporta/importa).

## Mobile e desktop

Sopra i 1024 px c'è la sidebar a sinistra (Home, Abitudini, Fitness, Scuola, Apprendimento, Progetti, AI Analyst; sotto Impostazioni, Sincronizza e profilo). Sotto i 1024 px c'è la barra in basso a 5 voci (Home, Abitudini, Fitness, Scuola, Altro) con le altre sezioni nel pannello "Altro".

## Avvio e build

```bash
npm install
npm run dev       # sviluppo su http://127.0.0.1:5173
npm run build     # build di produzione (in dist/)
npm run preview   # anteprima build su http://127.0.0.1:4173
npm run typecheck
npm test
```

## Dati e backup

Tutti i dati sono salvati in IndexedDB (database `mylife`) su questo dispositivo. Backup: **Impostazioni** → "Esporta backup" scarica `mylife-backup-AAAA-MM-GG.json`; "Scegli file…" → "Ripristina questi dati" sostituisce i dati attuali. La sincronizzazione tra dispositivi non è automatica: si passa dal backup JSON.

## Tecnologie

React + TypeScript + Vite + Tailwind + Dexie (IndexedDB) + vite-plugin-pwa. Nessun servizio a pagamento, nessun backend.
