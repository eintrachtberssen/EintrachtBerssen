import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import EventList from '../src/components/EventList.astro';
import type { Event } from '../src/lib/termine';

const render = async (props: Record<string, unknown>) => (await AstroContainer.create()).renderToString(EventList, { props });
const ev = (e: Partial<Event>): Event => ({ id: Math.random().toString(36), date: '2027-01-24', title: 'Punktspiel', bereich: 'Alte Herren', kind: 'spiel', source: 'cms', ...e });

describe('EventList', () => {
  it('zeigt Gegner, Heim/Auswärts und Ergebnis aus unserer Sicht', async () => {
    const html = await render({ today: '2027-02-01', events: [ev({ opponent: 'SV Werpeloh', home: false, result: [2, 1] })] });
    expect(html).toContain('bei SV Werpeloh');
    expect(html).toContain('Auswärts');
    expect(html).toMatch(/class="[^"]*win[^"]*"[^>]*>2:1/);
  });
  it('Farben: Sieg grün, Unentschieden schwarz, Niederlage rot', async () => {
    const html = await render({ today: '2027-02-01', events: [[3, 1], [2, 2], [1, 4]].map((result) => ev({ opponent: 'X', home: false, result: result as [number, number] })) });
    expect(html).toMatch(/win[^>]*>3:1/);
    expect(html).toMatch(/draw[^>]*>2:2/);
    expect(html).toMatch(/loss[^>]*>1:4/);
    const css = readFileSync('src/components/EventList.astro', 'utf8');
    expect(css).toMatch(/\.win \{ color: #0b7a3b; \}/);
    expect(css).toMatch(/\.draw \{ color: var\(--ink\); \}/);
    expect(css).toMatch(/\.loss \{ color: var\(--red\); \}/);
  });
  it('„Ergebnis folgt“ nur bei vergangenem Spiel ohne Ergebnis', async () => {
    const past = await render({ today: '2027-02-01', events: [ev({ opponent: 'X', home: true })] });
    expect(past).toContain('Ergebnis folgt');
    const dfb = await render({ today: '2027-02-01', events: [ev({ opponent: 'X', home: true, source: 'dfbnet' })] });
    expect(dfb).not.toContain('Ergebnis folgt');
    const future = await render({ today: '2027-01-01', events: [ev({ opponent: 'X', home: true })] });
    expect(future).not.toContain('Ergebnis folgt');
  });
  it('Termin ohne Uhrzeit: Titel, Wochentag, Filter-Attribute, Bereich-Chip auf Wunsch', async () => {
    const html = await render({ today: '2027-01-01', showBereich: true, events: [ev({ kind: 'termin', title: 'Generalversammlung', bereich: 'Verein', date: '2027-01-15' })] });
    expect(html).toContain('Generalversammlung');
    expect(html).toContain('15.1.');
    expect(html).toContain('>Fr<');
    expect(html).toContain('data-abteilung="Verein"');
    expect(html).not.toContain('data-heim');
  });
  it('Heimspiel bekommt data-heim für den Filter', async () => {
    const html = await render({ today: '2027-01-01', events: [ev({ opponent: 'X', home: true })] });
    expect(html).toContain('data-heim="1"');
    expect(html).toContain('data-abteilung="Fußball"');
  });
});
