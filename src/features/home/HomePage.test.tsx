import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../db';
import { toISODate } from '../../lib/date';
import { renderApp } from '../../test/renderApp';

beforeEach(async () => {
  await db.delete();
  await db.open();
});

describe('Home — anello centrale', () => {
  it('senza task mostra 0%', async () => {
    renderApp('/');
    expect(await screen.findByText('0%')).toBeInTheDocument();
    expect(screen.getByText(/0 di 0 task fatti oggi/)).toBeInTheDocument();
  });

  it('calcola la percentuale dai task reali di oggi', async () => {
    const today = toISODate(new Date());
    const now = new Date().toISOString();
    await db.tasks.put({ id: 't1', date: today, title: 'Uno', done: true, createdAt: now });
    await db.tasks.put({ id: 't2', date: today, title: 'Due', done: true, createdAt: now });
    await db.tasks.put({ id: 't3', date: today, title: 'Tre', done: true, createdAt: now });
    await db.tasks.put({ id: 't4', date: today, title: 'Quattro', done: false, createdAt: now });

    renderApp('/');
    expect(await screen.findByText('75%')).toBeInTheDocument();
    expect(screen.getByText(/3 di 4 task fatti oggi/)).toBeInTheDocument();
  });

  it('ignora i task di altri giorni', async () => {
    const now = new Date().toISOString();
    await db.tasks.put({ id: 't1', date: '2020-01-01', title: 'Vecchio', done: true, createdAt: now });
    renderApp('/');
    expect(await screen.findByText('0%')).toBeInTheDocument();
  });
});
