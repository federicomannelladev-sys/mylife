# MYLIFE · 2027

App personale per PC (web app / PWA installabile, offline-first). I dati stanno in locale sul computer (IndexedDB tramite Dexie) e si possono esportare/importare come backup JSON.

## Sezioni

- **Anello centrale (Home)**: 5 spicchi — Scuola, Fitness, Obiettivi, Progetti, Diario — attorno al cerchio "Oggi" con la percentuale della giornata (task del giorno completati).
- **Oggi** (`/oggi`): data, frase del giorno, task generali e con orario, spunta con percentuale, aggiunta rapida.
- **Scuola** (`/scuola`): materie libere, voti in decimi con tipo (scritto, orale, verifica) e nessun peso, media per materia e generale, grafico andamento, prossime verifiche con conto alla rovescia, voti recenti.
- **Fitness** (`/fitness`): "Allenato oggi" rapido (tipo + durata), calendario mensile dei giorni allenati, giorni di fila, costanza, ultimi allenamenti, import/export CSV (formato `data;tipo;durata_min`).
- **Obiettivi** (`/obiettivi`): avanzamento manuale 0-100 con cursore e barra, percentuale di obiettivi completati, barre colorate.
- **Progetti** (`/progetti`): card con titolo, avanzamento, scadenza e conto alla rovescia, collegamento a un obiettivo, elenco scadenze.
- **Diario** (`/diario`): una voce al giorno con testo, umore (5 faccine) ed energia (slider); resta in locale.
- **Backup** (`/impostazioni`): esporta/importa tutti i dati in un file JSON.

## Fuori da questa versione

- **Learning** e **AI Analyst**: non inclusi nella release 2027.
- **Abitudini**: sezione rimossa (come richiesto). I vecchi dati delle abitudini restano nel database locale, ma non sono più mostrati nell'interfaccia.
- **Symmetry**: non ha un'API pubblica, quindi Fitness usa inserimento manuale e import CSV.
- **Sincronizzazione** tra dispositivi: non automatica; usare backup JSON.

## Avvio e build

```bash
npm install
npm run dev       # sviluppo su http://127.0.0.1:5173
npm run build     # build di produzione (in dist/)
npm run preview   # anteprima build su http://127.0.0.1:4173
npm run typecheck
npm test
```

## Telefono e PC

Lo stesso codice si adatta allo schermo. Sotto i 768 px parte il layout compatto: anello verticale, task, allenamento veloce, voto veloce, diario e barra di navigazione in basso (Oggi, Scuola, Fitness, Diario, Altro). Sopra i 768 px resta il layout largo con sezioni affiancate e navigazione in alto. Su telefono, Obiettivi, Progetti, Anello e Backup si aprono da "Altro".

### Provare sul telefono (stessa rete Wi-Fi)

1. `npm run build`
2. `npx vite preview --host 0.0.0.0 --port 4173`
3. Dal telefono apri `http://IP-DEL-PC:4173` (trovi l'IP con `ipconfig` su Windows, voce "Indirizzo IPv4").
4. Chrome del telefono → menu → "Aggiungi alla schermata Home".

Nota: il service worker (offline e installazione) funziona solo su HTTPS o su `localhost`. Da un IP di rete in HTTP l'app funziona ma senza installazione/offline completi; per averli serve pubblicarla su HTTPS (es. un hosting statico) o usare un tunnel HTTPS.

## Installazione come PWA

Con `npm run preview` (o un server che serve `dist/`), apri `http://127.0.0.1:4173` in Chrome o Edge: icona di installazione nella barra indirizzi → "Installa MYLIFE". Dopo la prima visita l'app funziona offline.

## Dati e backup

Tutti i dati sono salvati in IndexedDB (database `mylife`) su questo PC. Per un backup: sezione **Backup** → "Esporta backup" scarica `mylife-backup-AAAA-MM-GG.json`. Per ripristinare: "Scegli file…" → controlla il riepilogo → "Ripristina questi dati" (sostituisce i dati attuali; il backup viene letto in una transazione unica).

## Tecnologie

React + TypeScript + Vite + Tailwind + Dexie (IndexedDB) + vite-plugin-pwa. Nessun servizio a pagamento, nessun backend.
