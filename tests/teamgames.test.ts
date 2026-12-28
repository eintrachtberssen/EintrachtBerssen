import { describe, expect, it } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import SectionView from '../src/components/SectionView.astro';
import JahresArchiv from '../src/components/JahresArchiv.astro';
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

describe('Kalenderjahr-Ansicht (Alte Herren)', () => {
  const items = [
    ev({ date: '2026-03-25', opponent: 'SV Lahn', home: true, result: [3, 1] }),
    ev({ date: '2026-10-07', opponent: 'SV Bokeloh', home: false, result: [2, 2] }),
    ev({ date: '2027-01-15', kind: 'termin', title: 'Weihnachtsfeier' }),
    ev({ date: '2027-03-24', opponent: 'SV Börger', home: true, result: undefined }),
  ];
  const year = (props: Record<string, unknown> = {}, archiv?: string) => render({ ...base, events: { mode: 'year', items, today: '2026-12-28', archiv, ...props } });
  it('laufendes Jahr mit Bilanz, Termine des neuen Jahres als Ausblick', async () => {
    const html = await year();
    expect(html).toContain('Jahr 2026');
    expect(html).not.toContain('Saison');
    expect(html).toMatch(/1 – 1 – 0/);
    expect(html).toContain('5:3');
    expect(html).toMatch(/<dd[^>]*>1 \/ 1<\/dd>/);
    expect(html.indexOf('Ausblick 2027')).toBeGreaterThan(html.indexOf('bei SV Bokeloh'));
    expect(html.indexOf('Weihnachtsfeier')).toBeGreaterThan(html.indexOf('Ausblick 2027'));
    expect(html.match(/is-next/g)).toHaveLength(1);
  });
  it('bietet beide Abos an, auch wenn gerade nichts ansteht', async () => {
    const html = await year({ items: [] });
    expect(html).toContain('Alte Herren inkl. Training');
    expect(html).toMatch(/href="webcal:\/\/[^"]+\/kalender\/alte-herren-training\.ics"/);
    expect(html).toContain('href="/kalender/alte-herren.xml"');
    expect(html).toContain('noch keine Spiele oder Termine');
  });
  it('Link zum Archiv nur, wenn es eins gibt', async () => {
    expect(await year()).not.toContain('Frühere Jahre');
    expect(await year({}, '/sport/fussball/herren/alte-herren/archiv/')).toMatch(/href="\/sport\/fussball\/herren\/alte-herren\/archiv\/"[^>]*>Frühere Jahre/);
  });
  it('andere Mannschaften behalten ein einziges Abo', async () => {
    const section = findSection(['fussball', 'herren', '1-herren'])!;
    const html = await render({ ...base, section, events: { mode: 'upcoming', items: season.slice(3), today: '2026-12-19' } });
    expect(html).not.toContain('inkl. Training');
  });
});

describe('Archiv nach Jahren', () => {
  const archiv = async (events: Event[]) => (await AstroContainer.create()).renderToString(JahresArchiv, { props: { events, today: '2027-06-20' } });
  it('neuestes Jahr zuerst und offen, Bilanz je Jahr', async () => {
    const html = await archiv([
      ev({ date: '2025-05-07', opponent: 'SV Lahn', home: true, result: [0, 1] }),
      ev({ date: '2026-03-25', opponent: 'SV Lahn', home: true, result: [3, 1] }),
      ev({ date: '2026-09-26', kind: 'termin', title: 'Raddecup' }),
      ev({ date: '2026-10-07', opponent: 'SV Bokeloh', home: false, result: [2, 2] }),
    ]);
    expect(html.indexOf('>2026<')).toBeLessThan(html.indexOf('>2025<'));
    expect(html.match(/<details[^>]*\bopen\b/g)).toHaveLength(1);
    expect(html).toContain('2 Spiele · 1 Sieg, 1 Unentschieden, 0 Niederlagen · 5:3 Tore');
    expect(html).toContain('1 Spiel · 0 Siege, 0 Unentschieden, 1 Niederlage · 0:1 Tore');
    expect(html).toContain('Raddecup');
  });
  it('Jahr ohne Ergebnisse: keine Bilanz', async () => {
    expect(await archiv([ev({ date: '2026-09-26', kind: 'termin', title: 'Raddecup' })])).not.toContain('Tore');
  });
  it('Leerzustand', async () => {
    expect(await archiv([])).toContain('noch keine früheren Jahre');
  });
});

describe('Aufbau der Mannschaftsseiten', () => {
  const widget = { id: '1d6dbd4a-6922-4f97-8fae-584e5a5ed8a0', type: 'team-matches' };
  const table = { id: '325ac7ea-f9d4-44f3-8c17-0467f369ff4a', type: 'table' };
  const post = (i: number) => ({ id: `p${i}`, data: { title: `Beitrag ${i}`, date: new Date(`2026-0${i}-01`), tags: ['Alte Herren'], gallery: [] } });
  const person = { id: 'c', data: { group: 'Fußball Senioren', name: 'Erika Muster', role: 'Alte Herren' } };

  it('Spielplan und Tabelle als Reiter (ohne JavaScript beide sichtbar)', async () => {
    const html = await render({ ...base, widget, tableWidget: table });
    expect(html).toContain('data-tabs');
    expect(html).toMatch(/role="tablist"[^>]*hidden/);
    expect(html).toContain('id="tabelle"');
    expect(html).toContain('id="panel-spielplan"');
  });
  it('nur Tabelle: keine Reiter', async () => {
    const html = await render({ ...base, tableWidget: table });
    expect(html).not.toContain('role="tablist"');
    expect(html).toContain('id="tabelle"');
  });
  it('Trainingszeiten und Ansprechpartner stehen in der Seitenleiste', async () => {
    const html = await render({ ...base, contacts: [person], trainingHtml: '<p>Mittwoch 19 Uhr</p>' });
    expect(html).toMatch(/<aside[^>]*team-side[\s\S]*Trainingszeiten[\s\S]*Erika Muster[\s\S]*<\/aside>/);
    expect(html).not.toContain('Lust mitzumachen');
  });
  it('ohne Trainingszeiten: Mitmach-Hinweis statt leerer Spalte', async () => {
    const html = await render({ ...base });
    expect(html).toContain('Lust mitzumachen');
    expect(html).toContain('Kontakt aufnehmen');
  });
  it('wenig Inhalt: Beiträge als Liste in der Hauptspalte, sonst höchstens drei Kacheln darunter', async () => {
    const posts = [1, 2, 3, 4].map(post);
    const light = await render({ ...base, posts });
    expect(light).toContain('news-list');
    expect(light).not.toContain('post-card');
    const full = await render({ ...base, posts, widget });
    expect(full).not.toContain('news-list');
    expect(full.match(/class="post-card/g)).toHaveLength(3);
    expect(full).toContain('Alle 4 Beiträge');
  });
  it('leerer Belegungs-Slot erzeugt keinen leeren Abschnitt', async () => {
    const html = await (await AstroContainer.create()).renderToString(SectionView, { props: base, slots: { belegung: '' } });
    expect(html).not.toContain('id="belegung"');
  });
  it('viele Ansprechpartner: Raster unter den Beiträgen statt Seitenleiste', async () => {
    const many = Array.from({ length: 7 }, (_, i) => ({ id: `c${i}`, data: { ...person.data, name: `Person ${i}` } }));
    const html = await render({ ...base, contacts: many });
    expect(html).not.toContain('team-people');
    expect(html).toMatch(/<section[^>]*id="ansprechpartner"/);
  });
});
