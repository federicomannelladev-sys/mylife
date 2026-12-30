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

  it('si apre con date vuote o malformate nei dati salvati e non li modifica', async () => {
    const today = toISODate(new Date());
    const nowIso = new Date().toISOString();
    await db.tasks.put({ id: 'ok', date: today, title: 'Task di oggi', done: false, createdAt: nowIso });
    await db.tasks.put({ id: 'vuoto', date: '', title: 'Task senza data', done: false, createdAt: nowIso });
    await db.tasks.put({ id: 'rotto', date: '2027-02-31', title: 'Task data storta', done: false, createdAt: nowIso });
    await db.subjects.put({ id: 's1', name: 'Filosofia', color: '#a78bfa', createdAt: nowIso });
    await db.exams.put({ id: 'e-vuota', subjectId: 's1', title: 'Verifica senza data', period: 'pentamestre', dueDate: '', createdAt: nowIso });
    await db.exams.put({ id: 'e-rotta', subjectId: 's1', title: 'Verifica rotta', period: 'pentamestre', dueDate: '2027-13-40', createdAt: nowIso });
    await db.plans.put({ id: 'p-vuoto', title: 'Progetto senza data', progress: 0, dueDate: '', createdAt: nowIso, updatedAt: nowIso });
    await db.plans.put({ id: 'p-rotto', title: 'Progetto rotto', progress: 0, dueDate: 'prima o poi', createdAt: nowIso, updatedAt: nowIso });
    await db.sessions.put({ id: 's-vuota', date: '', kind: 'Palestra', durationMin: 60, createdAt: nowIso });
    await db.diary.put({ id: 'd-vuota', date: '', text: 'Senza giorno', mood: 3, energy: 50, createdAt: nowIso, updatedAt: nowIso });

    renderApp('/oggi');

    expect(await screen.findByRole('heading', { name: formatLongDate(new Date()) })).toBeInTheDocument();
    expect(await screen.findByText('Task di oggi')).toBeInTheDocument();
    expect(screen.queryByText(/Qualcosa è andato storto/)).not.toBeInTheDocument();
    expect(screen.queryByText('Task senza data')).not.toBeInTheDocument();
    expect(screen.getByText(/“.+”/)).toBeInTheDocument();

    // Le frecce funzionano anche con questi dati.
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Giorno successivo' }));
    expect(screen.getByText('DOMANI')).toBeInTheDocument();

    // I dati salvati restano com'erano, date vuote comprese.
    expect((await db.tasks.get('vuoto'))?.date).toBe('');
    expect((await db.tasks.get('rotto'))?.date).toBe('2027-02-31');
    expect((await db.exams.get('e-vuota'))?.dueDate).toBe('');
    expect((await db.plans.get('p-vuoto'))?.dueDate).toBe('');
    expect((await db.sessions.get('s-vuota'))?.date).toBe('');
    expect((await db.diary.get('d-vuota'))?.date).toBe('');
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
