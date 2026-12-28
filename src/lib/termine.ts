// Termine und Spiele: CMS-Einträge (src/content/termine) und automatische Quellen (meinspielplan.de, DFBnet, Kalender)
// in einen gemeinsamen Typ bringen, sortieren, filtern und zusammenfassen. Reine Funktionen – getestet.
import type { MspPlan } from './meinspielplan';
import { teamMatches } from './meinspielplan';
import { SECTIONS, allTags } from '../data/sections';
import type { Bereich } from '../data/tags';

export type Event = {
  id: string;
  /** YYYY-MM-DD */
  date: string;
  /** HH:MM */
  time?: string;
  /** Ende, falls bekannt: YYYY-MM-DDTHH:MM, ganztägig YYYY-MM-DD (erster Tag danach) */
  end?: string;
  title: string;
  bereich: Bereich;
  kind: 'termin' | 'spiel';
  opponent?: string;
  home?: boolean;
  /** Ergebnis aus unserer Sicht (Tore bzw. Sätze) */
  result?: [number, number];
  /** z. B. Satzergebnisse */
  detail?: string;
  place?: string;
  source: 'cms' | 'meinspielplan' | 'dfbnet' | 'kalender';
  /** Spielkennung (DFBnet) – ein CMS-Termin mit derselben Kennung ersetzt das importierte Spiel */
  key?: string;
  bodyHtml?: string;
};

/** Felder eines Termins, wie sie das Schema in content.config.ts liefert. */
export type TerminData = {
  title: string;
  art: 'Termin' | 'Spiel';
  bereich: string;
  date: Date;
  time?: string;
  ort?: string;
  gegner?: string;
  heim?: 'Heim' | 'Auswärts';
  toreWir?: number;
  toreGegner?: number;
  spielkennung?: string;
};

/** Uhrzeit aus der Eingabemaske → „HH:MM“. YAML liest „9.30“ als Zahl, daher auch Zahlen annehmen. */
export function parseTime(v: unknown): string | undefined {
  let h: number, m: number;
  if (typeof v === 'number' && Number.isFinite(v)) {
    h = Math.floor(v);
    m = Math.round((v - h) * 100);
  } else {
    const r = /^\s*(\d{1,2})[:.](\d{2})\s*$/.exec(typeof v === 'string' ? v : '');
    if (!r) return undefined;
    h = Number(r[1]);
    m = Number(r[2]);
  }
  if (h > 23 || m > 59) return undefined;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function fromCms(entries: { id: string; data: TerminData; bodyHtml?: string }[]): Event[] {
  return entries.map(({ id, data: d, bodyHtml }) => {
    const spiel = d.art === 'Spiel';
    const hasResult = spiel && d.toreWir !== undefined && d.toreGegner !== undefined;
    return {
      id,
      date: d.date.toISOString().slice(0, 10),
      time: d.time,
      title: d.title,
      bereich: d.bereich as Bereich,
      kind: spiel ? 'spiel' : 'termin',
      opponent: spiel ? d.gegner : undefined,
      home: spiel && d.heim ? d.heim === 'Heim' : undefined,
      result: hasResult ? [d.toreWir!, d.toreGegner!] : undefined,
      place: d.ort,
      source: 'cms',
      key: d.spielkennung?.trim().replace(/^0+(?=.)/, '') || undefined,
      bodyHtml: bodyHtml?.trim() || undefined,
    };
  });
}

/** Volleyball-Punktspiele der eigenen Mannschaft aus meinspielplan.de. */
export function fromMeinspielplan(plan: MspPlan, team: string): Event[] {
  return teamMatches(plan, team).map((m) => {
    const home = m.home === team;
    const own = (p: [number, number]): [number, number] => (home ? p : [p[1], p[0]]);
    return {
      id: `msp-${m.nr}`,
      date: m.date,
      time: m.time || undefined,
      title: 'Punktspiel',
      bereich: 'Volleyball',
      kind: 'spiel',
      opponent: home ? m.away : m.home,
      home,
      result: m.result ? own(m.result) : undefined,
      detail: m.sets.length ? m.sets.map((s) => own(s).join(':')).join(' · ') : undefined,
      place: m.venue || undefined,
      source: 'meinspielplan',
    };
  });
}

const WOCHENTAGE = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
/** „2027-01-15“ → Tag, Monat und kurzer Wochentag für die Anzeige. */
export function dayParts(date: string): { day: number; month: number; weekday: string } {
  const [y, month, day] = date.split('-').map(Number);
  return { day, month, weekday: WOCHENTAGE[new Date(Date.UTC(y, month - 1, day)).getUTCDay()] };
}

/** Letzter Tag eines mehrtägigen Termins; undefined, wenn er am selben Tag oder in der Nacht danach endet. */
export function lastDay(e: Event): string | undefined {
  if (!e.end) return undefined;
  const [day, time] = e.end.split('T');
  const last = new Date(`${day}T00:00:00Z`);
  // Ganztägig ist `end` schon der Tag danach, und ein Ende vor 6 Uhr zählt noch zum Vorabend
  if (!time || time < '06:00') last.setUTCDate(last.getUTCDate() - 1);
  const iso = last.toISOString().slice(0, 10);
  return iso > e.date ? iso : undefined;
}

/** Hauptzeile eines Eintrags: bei Spielen „gegen …“/„bei …“, sonst der Titel. */
export const eventLabel = (e: Event): string => (e.kind === 'spiel' && e.opponent ? `${e.home === false ? 'bei' : 'gegen'} ${e.opponent}` : e.title);

const sortKey = (e: Event) => `${e.date} ${e.time ?? ''}`;
/** Eine Reihenfolge für alle Listen: Datum, dann Uhrzeit. */
export const byDate = (a: Event, b: Event) => sortKey(a).localeCompare(sortKey(b));
const dupKey = (e: Event) => `${e.bereich}|${e.date}|${(e.opponent ?? '').trim().toLowerCase()}`;

// Titel im Mannschaftskalender sind frei („Weihnachtsfeier“, „Weihnachtsfeier AH“) – dort zählen Tag und Art
const dayKey = (e: Event) => `${e.bereich}|${e.date}|${e.kind}`;

/** Alles zusammen, nach Datum/Uhrzeit sortiert. Gleiches Spiel aus mehreren Quellen: der CMS-Eintrag gewinnt. */
export function mergeEvents(...lists: Event[][]): Event[] {
  const all = lists.flat();
  const cms = all.filter((e) => e.source === 'cms');
  const cmsGames = new Set(cms.filter((e) => e.kind === 'spiel' && e.opponent).map(dupKey));
  const cmsKeys = new Set(cms.map((e) => e.key).filter(Boolean));
  const cmsDays = new Set(cms.map(dayKey));
  return all
    .filter((e) => e.source === 'cms' || (!cmsGames.has(dupKey(e)) && !(e.key && cmsKeys.has(e.key)) && !(e.source === 'kalender' && cmsDays.has(dayKey(e)))))
    .sort(byDate);
}

/** Heutiges Datum in deutscher Zeit (YYYY-MM-DD). */
export function berlinToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(now);
}

export const upcoming = (events: Event[], today: string) => events.filter((e) => e.date >= today);

export const forBereiche = (events: Event[], bereiche: readonly string[]) => events.filter((e) => bereiche.includes(e.bereich));

/** Saison vom 1. Juli bis 30. Juni, z. B. „2026/27“. */
export function seasonOf(date: string): string {
  const [y, m] = date.split('-').map(Number);
  const start = m >= 7 ? y : y - 1;
  return `${start}/${String(start + 1).slice(2)}`;
}

/** Kalenderjahr, z. B. „2027“. */
export const yearOf = (date: string) => date.slice(0, 4);

export const inSeason = (events: Event[], season: string) => events.filter((e) => seasonOf(e.date) === season);

export const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

export function groupByMonth(events: Event[]): { key: string; label: string; events: Event[] }[] {
  const groups: { key: string; label: string; events: Event[] }[] = [];
  for (const e of events) {
    const key = e.date.slice(0, 7);
    let g = groups.find((x) => x.key === key);
    if (!g) {
      const [y, m] = key.split('-').map(Number);
      g = { key, label: `${MONTHS[m - 1]} ${y}`, events: [] };
      groups.push(g);
    }
    g.events.push(e);
  }
  return groups;
}

export function bilanz(events: Event[]) {
  const games = events.filter((e) => e.kind === 'spiel');
  const played = games.filter((e) => e.result);
  const r = (f: (a: number, b: number) => boolean) => played.filter((e) => f(e.result![0], e.result![1])).length;
  return {
    played: played.length,
    won: r((a, b) => a > b),
    draw: r((a, b) => a === b),
    lost: r((a, b) => a < b),
    goals: played.reduce<[number, number]>((s, e) => [s[0] + e.result![0], s[1] + e.result![1]], [0, 0]),
    home: games.filter((e) => e.home === true).length,
    away: games.filter((e) => e.home === false).length,
  };
}

export type Abteilung = 'Verein' | 'Fußball' | 'Tennis' | 'Volleyball' | 'Rückensport' | 'Fitness/Gymnastik';
export const ABTEILUNGEN: Abteilung[] = ['Verein', 'Fußball', 'Volleyball', 'Tennis', 'Rückensport', 'Fitness/Gymnastik'];
const FUSSBALL = new Set<string>(allTags(SECTIONS.find((s) => s.slug === 'fussball')!));

export function abteilung(bereich: Bereich): Abteilung {
  if (FUSSBALL.has(bereich)) return 'Fußball';
  if (bereich === 'Verein' || bereich === 'Veranstaltung') return 'Verein';
  return bereich as Abteilung;
}
