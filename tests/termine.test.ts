import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parsePlan, teamMatches } from '../src/lib/meinspielplan';
import {
  abteilung, berlinToday, parseTime, bilanz, forBereiche, fromCms, fromMeinspielplan, groupByMonth, inSeason, mergeEvents, seasonOf, upcoming, yearOf,
  type Event,
} from '../src/lib/termine';

const fixture = (f: string) => readFileSync(new URL(`./fixtures/${f}`, import.meta.url), 'utf8');
const plan = parsePlan('https://www.meinspielplan.de/plan/zsPkN2', fixture('meinspielplan-uebersicht.html'), fixture('meinspielplan-tabelle.html'));

const cms = (id: string, data: Record<string, unknown>) =>
  ({ id, data: { title: 'Punktspiel', art: 'Spiel', bereich: 'Alte Herren', date: new Date('2027-01-24'), ...data } }) as any;

const ev = (e: Partial<Event>): Event => ({ id: Math.random().toString(36), date: '2026-12-20', title: 'X', bereich: 'Verein', kind: 'termin', source: 'cms', ...e });

describe('termine', () => {
  it('parseTime: Eingaben aus der Maske, auch als Zahl', () => {
    expect(parseTime('15:00')).toBe('15:00');
    expect(parseTime('9:30')).toBe('09:30');
    expect(parseTime('9.30')).toBe('09:30');
    expect(parseTime(9.3)).toBe('09:30');
    expect(parseTime(15)).toBe('15:00');
    expect(parseTime('')).toBeUndefined();
    expect(parseTime(null)).toBeUndefined();
    expect(parseTime('abends')).toBeUndefined();
    expect(parseTime('25:00')).toBeUndefined();
  });

  it('fromCms: Spiel mit Ergebnis aus unserer Sicht', () => {
    const [e] = fromCms([cms('a', { gegner: 'SV Werpeloh', heim: 'Auswärts', toreWir: 2, toreGegner: 1, time: '11:00', ort: 'Halle' })]);
    expect(e).toMatchObject({ kind: 'spiel', home: false, result: [2, 1], opponent: 'SV Werpeloh', date: '2027-01-24', time: '11:00', place: 'Halle', source: 'cms' });
  });
  it('fromCms: halbes Ergebnis zählt nicht, Spiel ohne Gegner behält Titel', () => {
    const [a, b] = fromCms([cms('a', { gegner: 'X', toreWir: 2 }), cms('b', { title: 'Hallenturnier' })]);
    expect(a.result).toBeUndefined();
    expect(b.opponent).toBeUndefined();
    expect(b.title).toBe('Hallenturnier');
  });
  it('fromCms: Termin ist kein Spiel, auch wenn Spielfelder gefüllt sind', () => {
    const [e] = fromCms([cms('a', { art: 'Termin', title: 'Generalversammlung', gegner: 'X', toreWir: 1, toreGegner: 0 })]);
    expect(e).toMatchObject({ kind: 'termin', title: 'Generalversammlung' });
    expect(e.result).toBeUndefined();
  });

  it('fromMeinspielplan: Volleyballspiele aus unserer Sicht', () => {
    const list = fromMeinspielplan(plan, 'Berßen');
    expect(list).toHaveLength(teamMatches(plan, 'Berßen').length);
    const m = list.find((e) => e.date === '2026-12-08')!;
    expect(m).toMatchObject({ kind: 'spiel', home: true, result: [3, 0], opponent: 'Neuscharrel', bereich: 'Volleyball', source: 'meinspielplan', time: '20:00' });
    expect(m.detail).toContain('25:11');
  });

  it('mergeEvents: CMS gewinnt bei Dublette, Termine ohne Uhrzeit zuerst', () => {
    const msp = fromMeinspielplan(plan, 'Berßen');
    const own = fromCms([cms('v', { bereich: 'Volleyball', date: new Date('2026-12-08'), gegner: 'neuscharrel', heim: 'Heim' })]);
    const merged = mergeEvents(msp, own);
    const day = merged.filter((e) => e.date === '2026-12-08' && e.bereich === 'Volleyball');
    expect(day).toHaveLength(1);
    expect(day[0].source).toBe('cms');
    const sorted = mergeEvents([ev({ id: '1', time: '10:00' }), ev({ id: '2' }), ev({ id: '3', date: '2026-12-19' })]);
    expect(sorted.map((e) => e.id)).toEqual(['3', '2', '1']);
  });

  it('CMS-Termin mit Spielkennung ersetzt das importierte DFBnet-Spiel (auch mit führender Null, anderes Datum)', () => {
    const dfb = ev({ id: 'dfb-10529112', key: '10529112', source: 'dfbnet', kind: 'spiel', bereich: '1. Herren', date: '2027-03-07', opponent: 'SV Polle', home: false });
    const [own] = fromCms([cms('p', { bereich: '1. Herren', date: new Date('2027-03-21'), gegner: 'SV Polle', heim: 'Auswärts', spielkennung: '010529112', toreWir: 3, toreGegner: 1 })]);
    expect(own.key).toBe('10529112');
    const merged = mergeEvents([dfb], [own]);
    expect(merged).toHaveLength(1);
    expect(merged[0]).toMatchObject({ source: 'cms', date: '2027-03-21', result: [3, 1] });
  });
  it('gleiches Spiel ohne Kennung: CMS gewinnt auch gegenüber DFBnet', () => {
    const dfb = ev({ source: 'dfbnet', kind: 'spiel', bereich: '1. Herren', date: '2027-03-07', opponent: 'SV Polle' });
    const own = ev({ source: 'cms', kind: 'spiel', bereich: '1. Herren', date: '2027-03-07', opponent: 'sv polle' });
    expect(mergeEvents([dfb], [own]).map((e) => e.source)).toEqual(['cms']);
  });

  it('upcoming: heute zählt noch dazu', () => {
    expect(upcoming([ev({ date: '2026-12-18' }), ev({ date: '2026-12-19' })], '2026-12-19').map((e) => e.date)).toEqual(['2026-12-19']);
  });
  it('berlinToday: deutsche Zeit', () => {
    expect(berlinToday(new Date('2026-12-19T23:30:00Z'))).toBe('2026-12-20');
    expect(berlinToday(new Date('2026-12-19T22:30:00Z'))).toBe('2026-12-19');
  });
  it('seasonOf / inSeason: 1. Juli bis 30. Juni', () => {
    expect(seasonOf('2026-06-30')).toBe('2025/26');
    expect(seasonOf('2026-07-01')).toBe('2026/27');
    expect(inSeason([ev({ date: '2026-06-30' }), ev({ date: '2027-01-01' })], '2026/27').map((e) => e.date)).toEqual(['2027-01-01']);
  });
  it('groupByMonth: deutsche Monatsnamen in Reihenfolge', () => {
    const g = groupByMonth([ev({ date: '2026-12-20' }), ev({ date: '2027-01-09' }), ev({ date: '2027-01-15' })]);
    expect(g.map((m) => [m.label, m.events.length])).toEqual([['Dezember 2026', 1], ['Januar 2027', 2]]);
  });
  it('bilanz: nur Spiele, Heim/Auswärts zählt alle', () => {
    const s = (r: [number, number] | undefined, home: boolean) => ev({ kind: 'spiel', result: r, home });
    expect(bilanz([s([4, 1], true), s([1, 3], false), s([2, 2], true), s(undefined, true), ev({})])).toEqual({
      played: 3, won: 1, draw: 1, lost: 1, goals: [7, 6], home: 3, away: 1,
    });
  });
  it('forBereiche / abteilung', () => {
    expect(forBereiche([ev({ bereich: 'Alte Herren' }), ev({ bereich: 'Tennis' })], ['Herren', 'Alte Herren']).map((e) => e.bereich)).toEqual(['Alte Herren']);
    expect(abteilung('Alte Herren')).toBe('Fußball');
    expect(abteilung('Fußball')).toBe('Fußball');
    expect(abteilung('Veranstaltung')).toBe('Verein');
    expect(abteilung('Volleyball')).toBe('Volleyball');
  });
});

describe('Kalender der Mannschaft einmischen', () => {
  const e = (x: Partial<Event>): Event => ({ id: Math.random().toString(36), date: '2027-01-15', title: 'Weihnachtsfeier', bereich: 'Alte Herren', kind: 'termin', source: 'kalender', ...x });
  it('CMS ersetzt den Kalendereintrag am selben Tag, aber nur bei gleicher Art und Mannschaft', () => {
    const cms = e({ id: 'cms', source: 'cms', title: 'Weihnachtsfeier AH' });
    const spiel = e({ id: 'spiel', kind: 'spiel', opponent: 'SV Lahn', time: '15:00' });
    const morgen = e({ id: 'morgen', date: '2027-01-16' });
    const andere = e({ id: 'andere', bereich: '1. Herren' });
    expect(mergeEvents([cms], [e({ id: 'doppelt' }), spiel, morgen, andere]).map((x) => x.id).sort()).toEqual(['andere', 'cms', 'morgen', 'spiel']);
  });
  it('yearOf', () => expect(yearOf('2027-01-15')).toBe('2027'));
});
