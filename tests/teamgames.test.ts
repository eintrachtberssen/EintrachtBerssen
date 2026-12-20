import { describe, expect, it } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import SectionView from '../src/components/SectionView.astro';
import { findSection } from '../src/data/sections';
import type { Event } from '../src/lib/termine';

const render = async (props: Record<string, unknown>) => (await AstroContainer.create()).renderToString(SectionView, { props });
const ev = (e: Partial<Event>): Event => ({ id: Math.random().toString(36), date: '2027-01-24', title: 'Punktspiel', bereich: 'Alte Herren', kind: 'spiel', source: 'cms', ...e });
const base = { section: findSection(['fussball', 'herren', 'alte-herren'])!, path: ['fussball', 'herren', 'alte-herren'], posts: [], contacts: [] };
const season = [
  ev({ date: '2026-08-29', opponent: 'SV Stavern', home: true, result: [4, 1] }),
  ev({ date: '2026-09-26', opponent: 'SV Groß Berßen', home: true, result: [2, 2] }),
  ev({ date: '2026-11-14', opponent: 'SC Spahnharrenstätte', home: true }),
  ev({ date: '2027-01-24', opponent: 'SV Werpeloh', home: false, time: '11:00' }),
];

describe('Spiele & Termine auf Mannschaftsseiten', () => {
  it('Saison-Ansicht: nächstes Spiel, Bilanz, Ergebnisse', async () => {
    const html = await render({ ...base, events: { mode: 'season', items: season, today: '2026-12-19' } });
    expect(html).toContain('Spiele &amp; Termine');
    expect(html).toContain('Saison 2026/27');
    expect(html).toContain('Nächstes Spiel');
    expect(html).toContain('SV Werpeloh');
    expect(html).toContain('Ergebnis folgt');
    expect(html).toMatch(/1 – 1 – 0/);
    expect(html).toContain('6:3');
    expect(html).toContain('Termine abonnieren');
    expect(html).toMatch(/href="webcal:\/\/[^"]+\/kalender\/alte-herren\.ics"/);
    expect(html).toContain('href="/kalender/alte-herren.xml"');
  });
  it('Anstehend-Ansicht: nur Liste, ohne Bilanz', async () => {
    const html = await render({ ...base, events: { mode: 'upcoming', items: season.slice(3), today: '2026-12-19' } });
    expect(html).toContain('Nächste Spiele &amp; Termine');
    expect(html).not.toContain('Saison 2026/27');
  });
  it('Anstehend-Ansicht zeigt das nächste Spiel ebenfalls als Kachel', async () => {
    const html = await render({ ...base, events: { mode: 'upcoming', items: season.slice(3), today: '2026-12-19' } });
    expect(html).toContain('Nächstes Spiel');
    expect(html).toContain('tg-next');
    expect(html).not.toContain('tg-figs');
    expect(html.match(/SV Werpeloh/g)).toHaveLength(1);
  });
  it('Übersicht mit mehreren Mannschaften: keine Kachel', async () => {
    const section = findSection(['fussball'])!;
    const html = await render({ ...base, section, path: ['fussball'], events: { mode: 'upcoming', items: season.slice(3), today: '2026-12-19' } });
    expect(html).not.toContain('tg-next');
  });
  it('ohne Termine kein Abschnitt', async () => {
    const html = await render(base);
    expect(html).not.toContain('Nächste Spiele');
    expect(html).not.toContain('id="spielplan"');
  });
});
