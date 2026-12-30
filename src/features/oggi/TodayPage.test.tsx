import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../db';
import { formatLongDate, parseISODate, toISODate } from '../../lib/date';
import { renderApp } from '../../test/renderApp';

beforeEach(async () => {
  await db.delete();
  await db.open();
});

function tomorrowISO(): string {
  const now = new Date();
  return toISODate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
}

describe('Oggi — giorni futuri', () => {
  it('scorre al giorno dopo, mostra task e impegni e aggiunge un task a quel giorno', async () => {
    const user = userEvent.setup();
    const tomorrow = tomorrowISO();
    const nowIso = new Date().toISOString();
    await db.tasks.put({ id: 't1', date: tomorrow, title: 'Palestra', done: false, createdAt: nowIso });
    await db.subjects.put({ id: 's1', name: 'Storia', color: '#a78bfa', createdAt: nowIso });
    await db.exams.put({ id: 'e1', subjectId: 's1', title: 'Interrogazione', period: 'pentamestre', dueDate: tomorrow, createdAt: nowIso });

    renderApp('/oggi');

    const next = await screen.findByRole('button', { name: 'Giorno successivo' });
    await user.click(next);

    expect(screen.getByText('DOMANI')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: formatLongDate(parseISODate(tomorrow)) })).toBeInTheDocument();
    expect(await screen.findByText('Palestra')).toBeInTheDocument();

    const impegni = screen.getByRole('region', { name: 'Impegni del giorno' });
    expect(within(impegni).getByText('Interrogazione')).toBeInTheDocument();
    expect(within(impegni).getByText('Verifica · Storia')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Titolo del task'), 'Compiti');
    await user.click(screen.getByRole('button', { name: 'Aggiungi' }));

    expect(await screen.findByText('Compiti')).toBeInTheDocument();
    await waitFor(async () => {
      const saved = await db.tasks.where('date').equals(tomorrow).toArray();
      expect(saved.map((t) => t.title).sort()).toEqual(['Compiti', 'Palestra']);
    });
  });

  it('torna a oggi con un tocco', async () => {
    const user = userEvent.setup();
    renderApp('/oggi');

    await user.click(await screen.findByRole('button', { name: 'Giorno successivo' }));
    expect(screen.getByText('DOMANI')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Torna a oggi' }));
    expect(screen.getByText('OGGI')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Torna a oggi' })).not.toBeInTheDocument();
  });
});
