import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../db';
import { renderApp } from '../test/renderApp';

beforeEach(async () => {
  await db.delete();
  await db.open();
});

describe('Rotte principali', () => {
  it('la home saluta Fede e mostra le card e le sezioni principali', async () => {
    renderApp('/');
    expect(await screen.findByRole('heading', { level: 1, name: 'Ciao Fede!' })).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'Navigazione principale' });
    for (const label of ['Home', 'Abitudini', 'Fitness', 'Scuola', 'Apprendimento', 'Progetti', 'AI Analyst']) {
      expect(within(nav).getByRole('link', { name: label })).toBeInTheDocument();
    }
  });

  it('cliccando Abitudini nella sidebar si apre la sezione', async () => {
    const user = userEvent.setup();
    renderApp('/');
    const nav = screen.getByRole('navigation', { name: 'Navigazione principale' });
    await user.click(within(nav).getByRole('link', { name: 'Abitudini' }));
    expect(await screen.findByText('Le tue abitudini')).toBeInTheDocument();
  });

  it.each([
    ['/oggi', 'Task del giorno'],
    ['/scuola', 'Materie'],
    ['/fitness', 'Ultimi allenamenti'],
    ['/abitudini', 'Le tue abitudini'],
    ['/apprendimento', 'Corsi e libri'],
    ['/progetti', 'Elenco scadenze'],
    ['/ai-analyst', 'Analisi settimanale'],
    ['/obiettivi', 'I tuoi obiettivi'],
    ['/diario', 'Il tuo diario'],
    ['/impostazioni', 'I tuoi dati'],
  ])('la rotta %s mostra la sezione', async (path, text) => {
    renderApp(path);
    expect(await screen.findByText(text)).toBeInTheDocument();
  });

  it('un indirizzo sconosciuto mostra la pagina 404', async () => {
    renderApp('/non-esiste');
    expect(await screen.findByRole('heading', { level: 1, name: 'Pagina non trovata' })).toBeInTheDocument();
  });
});

describe('Flusso Oggi', () => {
  it('aggiunge task, spunta, aggiorna percentuale e salva nel database', async () => {
    const user = userEvent.setup();
    renderApp('/oggi');

    const input = await screen.findByLabelText('Titolo del task');
    await user.type(input, 'Studiare chimica');
    await user.type(screen.getByLabelText('Orario (facoltativo)'), '09:30');
    await user.click(screen.getByRole('button', { name: 'Aggiungi' }));

    expect(await screen.findByText('Studiare chimica')).toBeInTheDocument();
    expect(screen.getByText('09:30')).toBeInTheDocument();
    expect(screen.getByText('0%')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Segna come fatto: Studiare chimica' }));
    expect(await screen.findByText('100%')).toBeInTheDocument();

    const stored = await db.tasks.toArray();
    expect(stored).toHaveLength(1);
    expect(stored[0]?.done).toBe(true);
    expect(stored[0]?.time).toBe('09:30');
  });
});

describe('Navigazione', () => {
  it('la sidebar permette di passare tra le sezioni', async () => {
    const user = userEvent.setup();
    renderApp('/');
    const nav = screen.getByRole('navigation', { name: 'Navigazione principale' });
    await user.click(within(nav).getByRole('link', { name: 'Apprendimento' }));
    expect(await screen.findByText('Corsi e libri')).toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: 'Apprendimento' })).toHaveClass('bg-white/10');
  });
});
