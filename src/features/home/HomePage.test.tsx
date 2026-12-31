import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../db';
import { toISODate } from '../../lib/date';
import { renderApp } from '../../test/renderApp';

beforeEach(async () => {
  await db.delete();
  await db.open();
});

describe('Home — nuovo stile', () => {
  it('saluta Fede e mostra le quattro card senza dati', async () => {
    renderApp('/');
    expect(await screen.findByRole('heading', { level: 1, name: 'Ciao Fede!' })).toBeInTheDocument();
    expect(screen.getByText('Continua a costruire la versione migliore di te.')).toBeInTheDocument();
    for (const label of ['Abitudini oggi', 'Allenamento', 'Studio oggi', 'Energia']) {
      expect(screen.getAllByText(label).length).toBeGreaterThan(0);
    }
    expect(screen.getByText('Nessuna attività per oggi. Aggiungi un task in Oggi o scrivilo qui sotto in «Aggiungi in fretta».')).toBeInTheDocument();
  });

  it('calcola le card dai dati reali di oggi', async () => {
    const today = toISODate(new Date());
    const now = new Date().toISOString();
    await db.habits.put({
      id: 'h1',
      name: 'Lettura',
      schedule: [1, 2, 3, 4, 5, 6, 7],
      area: 'habits',
      createdAt: now,
      updatedAt: now,
      completedDates: [today],
      skipReasons: {},
      points: 12,
    });
    await db.habits.put({
      id: 'h2',
      name: 'Acqua',
      schedule: [1, 2, 3, 4, 5, 6, 7],
      area: 'habits',
      createdAt: now,
      updatedAt: now,
      completedDates: [],
      skipReasons: {},
    });
    await db.sessions.put({ id: 's1', date: today, kind: 'Palestra', durationMin: 60, createdAt: now });
    await db.studySessions.put({ id: 'st1', date: today, minutes: 210, createdAt: now });
    await db.diary.put({ id: 'd1', date: today, text: '', mood: 4, energy: 80, createdAt: now, updatedAt: now });
    await db.tasks.put({ id: 't1', date: today, title: 'Studiare', time: '09:30', done: true, createdAt: now });

    renderApp('/');
    expect(await screen.findAllByText('1/2')).not.toHaveLength(0);
    expect(screen.getAllByText('60 min').length).toBeGreaterThan(0);
    expect(screen.getByText('3,5 h')).toBeInTheDocument();
    expect(screen.getByText('8/10')).toBeInTheDocument();
    expect(screen.getByText('Ottima giornata!')).toBeInTheDocument();
    expect(screen.getByText('Studiare')).toBeInTheDocument();
    expect(screen.getByText('09:30')).toBeInTheDocument();
  });

  it('mostra data e invito nel benvenuto mobile', async () => {
    renderApp('/');
    expect(await screen.findByText('Oggi è il tuo giorno!')).toBeInTheDocument();
  });
});
