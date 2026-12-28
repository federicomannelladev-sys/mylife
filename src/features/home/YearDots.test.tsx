import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../db';
import { renderApp } from '../../test/renderApp';

beforeEach(async () => {
  await db.delete();
  await db.open();
});

describe('Home — puntini dell\'anno', () => {
  it('mostra 365 puntini e accende solo i giorni con una cosa fatta', async () => {
    const now = new Date().toISOString();
    await db.tasks.bulkPut([
      { id: 't1', date: '2027-01-05', title: 'Fatto', done: true, createdAt: now },
      { id: 't2', date: '2027-01-06', title: 'Da fare', done: false, createdAt: now },
      { id: 't3', date: '2027-02-10', title: 'Fatto anche', done: true, createdAt: now },
    ]);

    const { container } = renderApp('/');
    expect(await screen.findByText('2 giorni su 365')).toBeInTheDocument();
    await waitFor(() => {
      const dots = container.querySelectorAll('[data-active]');
      expect(dots).toHaveLength(365);
      expect(container.querySelectorAll('[data-active="true"]')).toHaveLength(2);
    });
  });

  it('parte da 0 giorni su 365 senza dati', async () => {
    renderApp('/');
    expect(await screen.findByText('0 giorni su 365')).toBeInTheDocument();
  });
});
