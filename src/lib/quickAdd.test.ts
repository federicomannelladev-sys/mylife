import { describe, expect, it } from 'vitest';
import { parseQuickAdd, quickAddMessage, quickDayLabel } from './quickAdd';

// Lunedì 28 dicembre 2026.
const monday = new Date(2026, 11, 28, 10, 0);

describe('aggiunta rapida dalle frasi', () => {
  it('capisce "cena alle 20" come oggi alle 20:00', () => {
    const result = parseQuickAdd('cena alle 20', monday);
    expect(result).toMatchObject({
      title: 'cena',
      date: '2026-12-28',
      time: '20:00',
      hasDate: false,
      hasTime: true,
    });
  });

  it('capisce "studiare 2 ore domani alle 17"', () => {
    const result = parseQuickAdd('studiare 2 ore domani alle 17', monday);
    expect(result).toMatchObject({
      title: 'studiare 2 ore',
      date: '2026-12-29',
      time: '17:00',
      hasDate: true,
      hasTime: true,
    });
  });

  it('capisce un giorno della settimana: lunedì è oggi, da martedì è la settimana dopo', () => {
    const today = parseQuickAdd('palestra lunedì alle 18', monday);
    expect(today).toMatchObject({ title: 'palestra', date: '2026-12-28', time: '18:00' });

    const tuesday = new Date(2026, 11, 29, 10, 0);
    const next = parseQuickAdd('palestra lunedì alle 18', tuesday);
    expect(next).toMatchObject({ title: 'palestra', date: '2027-01-04', time: '18:00' });

    const sunday = parseQuickAdd('amici domenica', tuesday);
    expect(sunday).toMatchObject({ title: 'amici', date: '2027-01-03', hasDate: true, hasTime: false });
    expect(sunday.time).toBeUndefined();
  });

  it('capisce "stasera", "oggi", "dopodomani" e l\'orario con i minuti', () => {
    const evening = parseQuickAdd('studio stasera', monday);
    expect(evening).toMatchObject({ title: 'studio', date: '2026-12-28', hasDate: true, hasTime: false });

    const call = parseQuickAdd('call alle 20:30', monday);
    expect(call).toMatchObject({ title: 'call', time: '20:30', hasTime: true });

    const later = parseQuickAdd('rivedere appunti dopodomani ore 9', monday);
    expect(later).toMatchObject({ title: 'rivedere appunti', date: '2026-12-30', time: '09:00' });
  });

  it('se non c\'è l\'ora lascia il tempo vuoto e lo dice nel messaggio', () => {
    const result = parseQuickAdd('leggere un libro', monday);
    expect(result).toMatchObject({ title: 'leggere un libro', date: '2026-12-28', hasDate: false, hasTime: false });
    expect(result.time).toBeUndefined();
    expect(quickAddMessage(result, monday)).toBe('Aggiunto: leggere un libro · oggi, senza ora');

    const tomorrow = parseQuickAdd('comprare pane domani', monday);
    expect(quickAddMessage(tomorrow, monday)).toBe('Aggiunto: comprare pane · domani, senza ora');
  });

  it('se la frase contiene solo giorno e ora tiene il testo originale come titolo', () => {
    expect(parseQuickAdd('stasera', monday).title).toBe('stasera');
    expect(quickDayLabel('2027-01-04', monday)).toBe('Lunedì 4 gen');
  });
});
