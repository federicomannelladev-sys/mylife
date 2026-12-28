import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../db';
import { toISODate } from '../../lib/date';
import { renderApp } from '../../test/renderApp';

beforeEach(async () => {
  await db.delete();
  await db.open();
});

describe('Home — aggiunta rapida dalle frasi', () => {
  it('crea il task con giorno e ora capiti dalla frase', async () => {
    const user = userEvent.setup();
    const today = toISODate(new Date());
    renderApp('/');

    const section = await screen.findByRole('region', { name: 'Aggiunta rapida dalle frasi' });
    await user.type(within(section).getByLabelText("Scrivi un'attività con giorno e ora"), 'cena alle 20');
    await user.click(within(section).getByRole('button', { name: 'Aggiungi' }));

    expect(await screen.findByText(/Aggiunto: cena · oggi alle 20:00/)).toBeInTheDocument();
    await waitFor(async () => {
      const tasks = await db.tasks.toArray();
      expect(tasks).toHaveLength(1);
    });
    const task = (await db.tasks.toArray())[0]!;
    expect(task).toMatchObject({ title: 'cena', date: today, time: '20:00', done: false });
  });

  it('capisce "domani" e, senza ora, crea il task senza orario e lo dice', async () => {
    const user = userEvent.setup();
    renderApp('/');

    const section = await screen.findByRole('region', { name: 'Aggiunta rapida dalle frasi' });
    await user.type(within(section).getByLabelText("Scrivi un'attività con giorno e ora"), 'leggere domani');
    await user.click(within(section).getByRole('button', { name: 'Aggiungi' }));

    expect(await screen.findByText(/Aggiunto: leggere · domani, senza ora/)).toBeInTheDocument();
    await waitFor(async () => {
      expect(await db.tasks.count()).toBe(1);
    });
    const task = (await db.tasks.toArray())[0]!;
    expect(task.title).toBe('leggere');
    expect(task.time).toBeUndefined();
    expect(task.date).not.toBe(toISODate(new Date()));
  });
});
