import { describe, expect, it } from 'vitest';
import { aboSlugs, feedEvents, feedFor, feeds, fold, icsEscape, pageFor, plain, rssItem, rssTitle, summary, toIcs } from '../src/lib/kalender';
import type { Event } from '../src/lib/termine';

const ev = (e: Partial<Event>): Event => ({ id: 'x', date: '2027-01-24', title: 'Punktspiel', bereich: '1. Herren', kind: 'termin', source: 'cms', ...e });
const SITE = 'https://eintracht-berssen.de/';
const NOW = new Date('2026-12-19T23:10:00Z');
const unfold = (s: string) => s.replace(/\r\n /g, '');

describe('kalender', () => {
  it('Feeds: eindeutige Namen, gesamt, Verein und jede Mannschaft', () => {
    const slugs = feeds().map((f) => f.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(slugs).toEqual(expect.arrayContaining(['alle', 'verein', 'fussball', 'herren', '1-herren', 'a-jugend', 'volleyball']));
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9-]+$/);
  });

  it('Feeds filtern nach Bereich, Oberseiten enthalten ihre Mannschaften', () => {
    const list = [ev({ id: 'a', bereich: '1. Herren' }), ev({ id: 'b', bereich: 'A-Jugend' }), ev({ id: 'c', bereich: 'Veranstaltung' }), ev({ id: 'd', bereich: 'Volleyball' })];
    const ids = (slug: string) => feedEvents(list, feedFor(slug)!).map((e) => e.id);
    expect(ids('alle')).toEqual(['a', 'b', 'c', 'd']);
    expect(ids('1-herren')).toEqual(['a']);
    expect(ids('fussball')).toEqual(['a', 'b']);
    expect(ids('verein')).toEqual(['c']);
    expect(ids('volleyball')).toEqual(['d']);
  });

  it('pageFor: Mannschaftsseite oder Terminübersicht', () => {
    expect(pageFor('1. Herren')).toBe('/sport/fussball/herren/1-herren/');
    expect(pageFor('Volleyball')).toBe('/sport/volleyball/');
    expect(pageFor('Veranstaltung')).toBe('/verein/termine/');
  });

  it('summary: Heim/Auswärts richtig herum, Ergebnis aus Sicht der Heimelf', () => {
    expect(summary(ev({ kind: 'spiel', opponent: 'SV Lahn', home: true }))).toBe('1. Herren: Eintracht Berssen – SV Lahn (Punktspiel)');
    expect(summary(ev({ kind: 'spiel', opponent: 'SV Lahn', home: false, result: [3, 1] }))).toBe('1. Herren: SV Lahn – Eintracht Berssen (Punktspiel) 1:3');
    expect(summary(ev({ title: 'Weihnachtsfeier', bereich: 'Alte Herren' }))).toBe('Alte Herren: Weihnachtsfeier');
  });

  it('icsEscape und fold nach RFC 5545', () => {
    expect(icsEscape('a,b;c\\d\ne')).toBe('a\\,b\\;c\\\\d\\ne');
    const long = 'DESCRIPTION:' + 'ä'.repeat(60);
    const folded = fold(long);
    for (const l of folded.split('\r\n')) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75);
    expect(unfold(folded)).toBe(long);
    expect(fold('kurz')).toBe('kurz');
  });

  it('plain: HTML aus der Beschreibung zu Text', () => {
    expect(plain('<p>Treffen <strong>9 Uhr</strong> &amp; Grillen</p><p>Zweite</p>')).toBe('Treffen 9 Uhr & Grillen\nZweite');
  });

  it('toIcs: gültiger Kalender mit Uhrzeit, ganztägig, Ort und Link', () => {
    const ics = toIcs([
      ev({ id: 'spiel-1', kind: 'spiel', opponent: 'SV Lahn', home: true, time: '15:00', place: 'Sportplatz, Berssen' }),
      ev({ id: 'fest', title: 'Sommerfest', bereich: 'Veranstaltung', date: '2027-07-03' }),
      ev({ id: 'spät', title: 'Nachtturnier', time: '23:00', date: '2027-12-31' }),
    ], { name: 'SV Eintracht Berssen – 1. Herren', site: SITE, now: NOW });
    expect(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n')).toBe(true);
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(ics).not.toMatch(/[^\r]\n/);
    const u = unfold(ics);
    expect(u).toContain('UID:spiel-1@eintracht-berssen.de');
    expect(u).toContain('DTSTAMP:20261219T231000Z');
    expect(u).toContain('DTSTART;TZID=Europe/Berlin:20270124T150000');
    expect(u).toContain('DTEND;TZID=Europe/Berlin:20270124T170000');
    expect(u).toContain('LOCATION:Sportplatz\\, Berssen');
    expect(u).toContain('URL:https://eintracht-berssen.de/sport/fussball/herren/1-herren/');
    expect(u).toContain('DESCRIPTION:Heimspiel\\nMehr: https://eintracht-berssen.de/sport/fussball/herren/1-herren/');
    expect(u).toContain('DTSTART;VALUE=DATE:20270703\r\nDTEND;VALUE=DATE:20270704');
    expect(u).toContain('DTEND;TZID=Europe/Berlin:20280101T010000');
    expect(u).toContain('BEGIN:VTIMEZONE');
    expect(u.match(/BEGIN:VEVENT/g)).toHaveLength(3);
    expect(u.match(/END:VEVENT/g)).toHaveLength(3);
  });

  it('toIcs: Base-Pfad in Links (Testseite auf GitHub Pages)', () => {
    const u = unfold(toIcs([ev({})], { name: 'x', site: 'https://eintrachtberssen.github.io/EintrachtBerssen/', now: NOW }));
    expect(u).toContain('URL:https://eintrachtberssen.github.io/EintrachtBerssen/sport/fussball/herren/1-herren/');
    expect(u).toContain('UID:x@eintrachtberssen.github.io');
  });

  it('RSS: lesbarer Titel und feste Kennung', () => {
    expect(rssTitle(ev({ kind: 'spiel', opponent: 'SV Lahn', home: false, time: '15:00' }))).toBe('So 24.1.2027, 15:00 Uhr · 1. Herren bei SV Lahn (Punktspiel)');
    expect(rssTitle(ev({ title: 'Weihnachtsfeier', bereich: 'Alte Herren', date: '2027-01-15' }))).toBe('Fr 15.1.2027 · Alte Herren: Weihnachtsfeier');
    const item = rssItem(ev({ id: 'msp-7' }), SITE);
    expect(item.link).toBe('https://eintracht-berssen.de/sport/fussball/herren/1-herren/');
    expect(item.customData).toBe('<guid isPermaLink="false">msp-7@eintracht-berssen.de</guid>');
  });
});

describe('Abo inkl. Training (Alte Herren)', () => {
  it('eigener Feed, nur bei den Alten Herren angeboten', () => {
    expect(feedFor('alte-herren-training')).toMatchObject({ title: 'Alte Herren inkl. Training', bereiche: ['Alte Herren'], training: true, page: '/sport/fussball/herren/alte-herren/' });
    expect(feeds().filter((f) => f.training).map((f) => f.slug)).toEqual(['alte-herren-training']);
    expect(aboSlugs('alte-herren')).toEqual(['alte-herren', 'alte-herren-training']);
    expect(aboSlugs('1-herren')).toEqual(['1-herren']);
    expect(aboSlugs('herren')).toEqual(['herren']);
  });
  it('kein Training in den übrigen Feeds, sortiert im Trainings-Abo', () => {
    const events = [ev({ id: 'a', bereich: 'Alte Herren', date: '2027-03-01' }), ev({ id: 'b', bereich: 'Alte Herren', date: '2027-03-20' })];
    const trainings = [ev({ id: 't', bereich: 'Alte Herren', title: 'Training', date: '2027-03-10' })];
    const ids = (slug: string) => feedEvents(events, feedFor(slug)!, trainings).map((e) => e.id);
    expect(ids('alte-herren-training')).toEqual(['a', 't', 'b']);
    for (const slug of ['alle', 'fussball', 'herren', 'alte-herren']) expect(ids(slug)).toEqual(['a', 'b']);
  });
  it('Ende aus dem Kalender statt pauschal zwei Stunden', () => {
    const out = toIcs([ev({ time: '19:30', date: '2027-03-24', end: '2027-03-24T21:15' }), ev({ date: '2027-06-11', end: '2027-06-14' })], { name: 'x', site: SITE, now: NOW });
    expect(out).toContain('DTEND;TZID=Europe/Berlin:20270324T211500');
    expect(out).toContain('DTSTART;VALUE=DATE:20270611\r\nDTEND;VALUE=DATE:20270614');
  });
});
