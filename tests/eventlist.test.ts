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
  it('mehrtägige Termine zeigen den letzten Tag', async () => {
    const t = (e: Partial<Event>) => render({ today: '2027-01-01', events: [ev({ kind: 'termin', title: 'Sommerferien', date: '2027-07-08', ...e })] });
    expect(await t({ end: '2027-08-19' })).toContain('bis Mi 18.8.');
    expect(await t({ time: '18:00', end: '2027-07-10T12:00' })).toContain('bis Sa 10.7.');
    expect(await t({ end: '2027-07-09' })).not.toContain('bis ');
    expect(await t({ time: '18:00', end: '2027-07-08T23:00' })).not.toContain('bis ');
    expect(await t({ time: '20:00', end: '2027-07-09T01:00' })).not.toContain('bis ');
  });
  it('Heimspiel bekommt data-heim für den Filter', async () => {
    const html = await render({ today: '2027-01-01', events: [ev({ opponent: 'X', home: true })] });
    expect(html).toContain('data-heim="1"');
    expect(html).toContain('data-abteilung="Fußball"');
  });
});
