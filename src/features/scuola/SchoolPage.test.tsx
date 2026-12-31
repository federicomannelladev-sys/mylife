import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../db';
import { formatLongDate, parseISODate, toISODate } from '../../lib/date';
import { renderApp } from '../../test/renderApp';

beforeEach(async () => {
  await db.delete();
  await db.open();
});

const now = new Date();
const year = now.getFullYear();
const month = now.getMonth();
const dayIso = (day: number) => toISODate(new Date(year, month, day));
const dayLabel = (day: number) => formatLongDate(new Date(year, month, day));

async function seedSubject(id = 's1', name = 'Storia') {
  await db.subjects.put({ id, name, color: '#a78bfa', createdAt: new Date().toISOString() });
}

async function seedExam(id: string, subjectId: string, title: string, dueDate: string, time?: string) {
  await db.exams.put({
    id,
    subjectId,
    title,
    period: 'trimestre',
    dueDate,
    time,
    createdAt: new Date().toISOString(),
  });
}

describe('Scuola — calendario e impegni del giorno', () => {
  it('cliccando il giorno 7 mostra la verifica di quel giorno con materia, tipo e orario', async () => {
    const user = userEvent.setup();
    await seedSubject();
    await seedExam('e1', 's1', 'Verifica', dayIso(7), '09:00');

    renderApp('/scuola');

    const day7 = await screen.findByRole('button', { name: dayLabel(7) });
    await user.click(day7);

    expect(day7).toHaveAttribute('aria-pressed', 'true');
    const panel = screen.getByRole('region', { name: 'Impegni del giorno' });
    expect(within(panel).getByText('Verifica · Storia')).toBeInTheDocument();
    expect(within(panel).getByText('Ore 09:00')).toBeInTheDocument();
  });

  it('cliccando un giorno vuoto mostra "Nessun impegno"', async () => {
    const user = userEvent.setup();
    await seedSubject();
    await seedExam('e1', 's1', 'Verifica', dayIso(7));

    renderApp('/scuola');

    const emptyDay = await screen.findByRole('button', { name: dayLabel(20) });
    await user.click(emptyDay);

    expect(emptyDay).toHaveAttribute('aria-pressed', 'true');
    const panel = screen.getByRole('region', { name: 'Impegni del giorno' });
    expect(within(panel).getByText(/Nessun impegno/)).toBeInTheDocument();
    expect(within(panel).queryByText(/Verifica/)).not.toBeInTheDocument();
  });

  it('più eventi nello stesso mese compaiono solo nel giorno selezionato', async () => {
    const user = userEvent.setup();
    await seedSubject('s1', 'Chimica');
    await seedSubject('s2', 'Storia');
    await seedExam('e1', 's1', 'Verifica', dayIso(7), '11:00');
    await seedExam('e2', 's2', 'Interrogazione', dayIso(12), '08:30');

    renderApp('/scuola');

    await user.click(await screen.findByRole('button', { name: dayLabel(7) }));
    let panel = screen.getByRole('region', { name: 'Impegni del giorno' });
    expect(within(panel).getByText('Verifica · Chimica')).toBeInTheDocument();
    expect(within(panel).queryByText(/Storia/)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: dayLabel(12) }));
    panel = screen.getByRole('region', { name: 'Impegni del giorno' });
    expect(within(panel).getByText('Interrogazione · Storia')).toBeInTheDocument();
    expect(within(panel).getByText('Ore 08:30')).toBeInTheDocument();
    expect(within(panel).queryByText(/Chimica/)).not.toBeInTheDocument();
  });

  it('un evento creato oggi con "Aggiungi in fretta" compare subito nel giorno di oggi', async () => {
    const user = userEvent.setup();
    await seedSubject();

    renderApp('/scuola');

    await user.type(
      await screen.findByLabelText('Aggiungi voto o verifica in fretta'),
      `verifica Storia entro il ${now.getDate()}`,
    );
    await user.click(screen.getByRole('button', { name: 'Aggiungi' }));

    const todayButton = screen.getByRole('button', { name: dayLabel(now.getDate()) });
    await user.click(todayButton);

    expect(todayButton).toHaveAttribute('aria-pressed', 'true');
    const panel = screen.getByRole('region', { name: 'Impegni del giorno' });
    expect(within(panel).getByText('Verifica · Storia')).toBeInTheDocument();
  });

  it('un evento creato con "Aggiungi in fretta" per il 7 gennaio compare nel calendario su quel giorno', async () => {
    const user = userEvent.setup();
    await seedSubject();

    const base = new Date();
    const todayStart = new Date(base.getFullYear(), base.getMonth(), base.getDate());
    const jan7 = new Date(base.getFullYear(), 0, 7);
    const expected = toISODate(
      jan7.getTime() >= todayStart.getTime() ? jan7 : new Date(base.getFullYear() + 1, 0, 7),
    );

    renderApp('/scuola');

    await user.type(
      await screen.findByLabelText('Aggiungi voto o verifica in fretta'),
      'verifica storia entro il 7 gennaio',
    );
    await user.click(screen.getByRole('button', { name: 'Aggiungi' }));

    const expectedButton = screen.getByRole('button', { name: formatLongDate(parseISODate(expected)) });
    expect(expectedButton).toHaveAttribute('aria-pressed', 'true');
    const panel = screen.getByRole('region', { name: 'Impegni del giorno' });
    expect(within(panel).getByText('Verifica · Storia')).toBeInTheDocument();
  });

  it('un evento creato dal modulo con data di oggi compare subito nel giorno di oggi', async () => {
    const user = userEvent.setup();
    await seedSubject();

    renderApp('/scuola');

    await user.click(await screen.findByRole('button', { name: 'Verifica' }));
    await user.selectOptions(screen.getByLabelText('Materia verifica'), 's1');
    await user.type(screen.getByLabelText('Argomento verifica'), 'Compito');
    await user.type(screen.getByLabelText('Orario verifica'), '10:30');
    await user.click(screen.getByRole('button', { name: 'Aggiungi verifica' }));

    const todayButton = screen.getByRole('button', { name: dayLabel(now.getDate()) });
    await user.click(todayButton);

    expect(todayButton).toHaveAttribute('aria-pressed', 'true');
    const panel = screen.getByRole('region', { name: 'Impegni del giorno' });
    expect(within(panel).getByText('Compito · Storia')).toBeInTheDocument();
    expect(within(panel).getByText('Ore 10:30')).toBeInTheDocument();
  });
});
