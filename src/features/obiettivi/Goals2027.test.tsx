import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../db';
import { renderApp } from '../../test/renderApp';

beforeEach(async () => {
  await db.delete();
  await db.open();
});

describe('Obiettivi 2027', () => {
  it('carica i predefiniti e calcola i conteggi sul numero reale di voci', async () => {
    renderApp('/obiettivi');
    expect(await screen.findByText(/0 su 11/)).toBeInTheDocument();
    await waitFor(async () => {
      expect(await db.yearGoals.count()).toBe(20);
    });
    expect(screen.getByText(/0 su 9/)).toBeInTheDocument();
  });

  it('aggiunge, modifica ed elimina un obiettivo annuale', async () => {
    const user = userEvent.setup();
    renderApp('/obiettivi');
    await screen.findByText(/0 su 11/);

    await user.click(screen.getAllByRole('button', { name: 'Aggiungi obiettivo' })[0]!);
    await user.type(screen.getByLabelText('Titolo nuovo obiettivo annuale'), 'Leggere 30 minuti');
    await user.type(screen.getByLabelText('Valore obiettivo nuovo'), '30');
    await user.type(screen.getByLabelText('Unità nuovo obiettivo'), 'minuti');
    await user.click(screen.getByRole('button', { name: 'Salva obiettivo' }));

    expect(await screen.findByText('Leggere 30 minuti')).toBeInTheDocument();
    expect(screen.getByText(/su 12/)).toBeInTheDocument();

    // Modifica: porta il target sotto il valore attuale già inserito.
    const current = screen.getByLabelText('Valore attuale di 24 libri letti');
    await user.clear(current);
    await user.type(current, '20');
    await waitFor(async () => {
      expect((await db.yearGoals.get('annuale-06'))?.current).toBe(20);
    });

    await user.click(screen.getByRole('button', { name: 'Modifica obiettivo 24 libri letti' }));
    const target = screen.getByLabelText('Valore obiettivo');
    await user.clear(target);
    await user.type(target, '10');
    await user.click(screen.getByRole('button', { name: 'Salva' }));

    await waitFor(async () => {
      const saved = await db.yearGoals.get('annuale-06');
      expect(saved?.target).toBe(10);
      expect(saved?.current).toBe(10);
      expect(saved?.done).toBe(true);
    });

    await user.click(screen.getByRole('button', { name: 'Elimina obiettivo Leggere 30 minuti' }));
    await waitFor(async () => {
      expect(await db.yearGoals.count()).toBe(20);
    });
    expect(screen.getByText(/su 11/)).toBeInTheDocument();
  });

  it('aggiunge un obiettivo del mese, lo sposta di mese e lo elimina', async () => {
    const user = userEvent.setup();
    renderApp('/obiettivi');
    await screen.findByText(/0 su 9/);

    await user.click(screen.getAllByRole('button', { name: 'Aggiungi obiettivo' })[1]!);
    await user.selectOptions(screen.getByLabelText('Mese nuovo obiettivo'), 'Giugno');
    await user.type(screen.getByLabelText('Testo nuovo obiettivo mensile'), 'Prova mensile');
    await user.click(screen.getByRole('button', { name: 'Salva obiettivo' }));

    expect(await screen.findByText('Prova mensile')).toBeInTheDocument();
    expect(screen.getByText(/su 10/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Modifica obiettivo del mese Giugno: Prova mensile' }));
    await user.selectOptions(screen.getByLabelText('Mese obiettivo'), 'Gennaio');
    const title = screen.getByLabelText('Testo obiettivo mensile');
    await user.clear(title);
    await user.type(title, 'Prova spostata');
    await user.click(screen.getByRole('button', { name: 'Salva' }));

    const moved = await screen.findByText('Prova spostata');
    expect(moved).toBeInTheDocument();
    const item = moved.closest('li')!;
    expect(within(item).getByText('Gennaio')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Elimina obiettivo del mese Gennaio: Prova spostata' }));
    await waitFor(async () => {
      expect(await db.yearGoals.count()).toBe(20);
    });
  });
});
