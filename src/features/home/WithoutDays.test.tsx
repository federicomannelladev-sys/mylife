import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../db';
import { getSetting } from '../../db/settings';
import { toISODate } from '../../lib/date';
import { renderApp } from '../../test/renderApp';

function shiftToday(days: number): string {
  const now = new Date();
  return toISODate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days));
}

beforeEach(async () => {
  await db.delete();
  await db.open();
});

describe('Home — Giorni senza', () => {
  it('aggiunge un contatore, segna oggi e fa salire la serie', async () => {
    const user = userEvent.setup();
    renderApp('/');

    const section = await screen.findByRole('region', { name: 'Giorni senza' });
    await user.type(within(section).getByLabelText('Cosa vuoi evitare'), 'social');
    await user.click(within(section).getByRole('button', { name: 'Aggiungi' }));
    expect(await within(section).findByText('social')).toBeInTheDocument();
    expect(within(section).getByText('0')).toBeInTheDocument();

    await user.click(within(section).getByRole('button', { name: 'Oggi ho resistito: social' }));
    expect(await within(section).findByText('1')).toBeInTheDocument();
    expect(within(section).getByText('giorno di fila · oggi fatto')).toBeInTheDocument();

    await waitFor(async () => {
      const saved = await getSetting<{ id: string; name: string; days: string[] }[]>('senza.counters');
      expect(saved?.[0]?.days).toEqual([toISODate(new Date())]);
    });

    // Tocco di nuovo: il giorno si toglie e la serie torna a zero.
    await user.click(within(section).getByRole('button', { name: 'Oggi ho resistito: social' }));
    expect(await within(section).findByText('0')).toBeInTheDocument();
  });

  it('continua la serie da ieri e si azzera se manca un giorno', async () => {
    const user = userEvent.setup();
    await db.settings.put({
      key: 'senza.counters',
      value: [
        { id: 'c1', name: 'zuccheri', days: [shiftToday(-2), shiftToday(-1)], createdAt: new Date().toISOString() },
        { id: 'c2', name: 'dolci', days: [shiftToday(-3)], createdAt: new Date().toISOString() },
      ],
      updatedAt: new Date().toISOString(),
    });

    renderApp('/');
    const section = await screen.findByRole('region', { name: 'Giorni senza' });
    expect(await within(section).findByText('zuccheri')).toBeInTheDocument();
    expect(within(section).getByText('2')).toBeInTheDocument();
    expect(within(section).getByText('dolci')).toBeInTheDocument();
    // "dolci" ha un giorno troppo vecchio: la serie è 0.
    expect(within(section).getByText('0')).toBeInTheDocument();

    await user.click(within(section).getByRole('button', { name: 'Oggi ho resistito: zuccheri' }));
    await waitFor(() => {
      expect(within(section).getByText('3')).toBeInTheDocument();
    });
  });

  it('modifica il nome ed elimina un contatore', async () => {
    const user = userEvent.setup();
    await db.settings.put({
      key: 'senza.counters',
      value: [{ id: 'c1', name: 'social', days: [], createdAt: new Date().toISOString() }],
      updatedAt: new Date().toISOString(),
    });
    renderApp('/');

    await user.click(await screen.findByRole('button', { name: 'Modifica contatore social' }));
    const input = screen.getByLabelText('Nuovo nome per social');
    await user.clear(input);
    await user.type(input, 'social a letto');
    await user.click(screen.getByRole('button', { name: 'Salva nome' }));

    expect(await screen.findByText('social a letto')).toBeInTheDocument();
    await waitFor(async () => {
      const saved = await getSetting<{ name: string }[]>('senza.counters');
      expect(saved?.[0]?.name).toBe('social a letto');
    });

    await user.click(screen.getByRole('button', { name: 'Elimina contatore social a letto' }));
    await waitFor(async () => {
      expect(await getSetting('senza.counters')).toEqual([]);
    });
  });
});
