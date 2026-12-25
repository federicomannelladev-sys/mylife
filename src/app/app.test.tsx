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
  it('la home mostra il titolo "Il tuo anno" e l\'anello con Oggi', async () => {
    renderApp('/');
    expect(await screen.findByRole('heading', { level: 1, name: /Il tuo anno/ })).toBeInTheDocument();
    expect(screen.getByText('MYLIFE · 2027')).toBeInTheDocument();
    expect(screen.getAllByText('Oggi').length).toBeGreaterThan(0);
    for (const label of ['SCUOLA', 'FITNESS', 'OBIETTIVI', 'PROGETTI', 'DIARIO']) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });

  it('cliccando uno spicchio si apre la sezione Scuola', async () => {
    const user = userEvent.setup();
    renderApp('/');
    await user.click(screen.getByRole('link', { name: 'Apri SCUOLA' }));
    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.getByText('media generale')).toBeInTheDocument();
  });

  it.each([
    ['/oggi', 'Task del giorno'],
    ['/scuola', 'Materie'],
    ['/fitness', 'Ultimi allenamenti'],
    ['/obiettivi', 'I tuoi obiettivi'],
    ['/progetti', 'Elenco scadenze'],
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

  it('la sezione Habit non esiste più', async () => {
    renderApp('/habits');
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
  it('l\'header permette di passare tra le sezioni', async () => {
    const user = userEvent.setup();
    renderApp('/');
    const nav = screen.getByRole('navigation', { name: 'Navigazione principale' });
    await user.click(within(nav).getByRole('link', { name: 'Diario' }));
    expect(await screen.findByText('Il tuo diario')).toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: 'Diario' })).toHaveClass('bg-white/10');
  });
});
