// Termine zum Abonnieren: iCalendar (.ics, RFC 5545) für Kalender-Apps und RSS für Feedreader.
// Ein Feed je Mannschaft/Abteilung (Sport-Seiten), dazu „alle“ und „verein“. Reine Funktionen – getestet.
import { allTags, flattenSections } from '../data/sections';
import { SITE } from '../data/site';
import { byDate, type Event } from './termine';

export type Feed = {
  /** Dateiname ohne Endung: /kalender/<slug>.ics bzw. .xml */
  slug: string;
  title: string;
  /** Bereiche, die hineingehören; undefined = alle */
  bereiche?: readonly string[];
  /** Seite, auf die Termine verlinken */
  page: string;
  /** Enthält auch das Training aus dem Mannschaftskalender */
  training?: boolean;
};

export const FEED_ALL = 'alle';

/** Mannschaft mit eigenem Kalender (Secret AH_KALENDER_URL, siehe teamkalender.ts). */
export const KALENDER_TEAM = { slug: 'alte-herren', bereich: 'Alte Herren' } as const;
const TRAINING_FEED = `${KALENDER_TEAM.slug}-training`;

/** Alle Feeds: gesamt, Vereinstermine und jede Sport-Seite (inkl. Unterseiten wie „Herren“). */
export function feeds(): Feed[] {
  return [
    { slug: FEED_ALL, title: 'Alle Termine', page: '/verein/termine/' },
    { slug: 'verein', title: 'Vereinstermine', bereiche: ['Verein', 'Veranstaltung'], page: '/verein/termine/' },
    ...flattenSections().map(({ path, section }) => ({
      slug: section.slug, title: section.title, bereiche: allTags(section), page: `/sport/${path.join('/')}/`,
    })),
    { slug: TRAINING_FEED, title: `${KALENDER_TEAM.bereich} inkl. Training`, bereiche: [KALENDER_TEAM.bereich], page: pageFor(KALENDER_TEAM.bereich), training: true },
  ];
}

export const feedFor = (slug: string) => feeds().find((f) => f.slug === slug);

/** Abos, die auf der Seite einer Mannschaft angeboten werden (Alte Herren: auch inkl. Training). */
export const aboSlugs = (slug: string) => (slug === KALENDER_TEAM.slug ? [slug, TRAINING_FEED] : [slug]);

export function feedEvents(events: Event[], feed: Feed, trainings: Event[] = []): Event[] {
  const all = feed.training ? [...events, ...trainings].sort(byDate) : events;
  return feed.bereiche ? all.filter((e) => feed.bereiche!.includes(e.bereich)) : all;
}

/** Seite der Mannschaft zu einem Bereich (z. B. „1. Herren“ → /sport/fussball/herren/1-herren/). */
export function pageFor(bereich: string): string {
  const hit = flattenSections().find(({ section }) => section.tags.includes(bereich as never));
  return hit ? `/sport/${hit.path.join('/')}/` : '/verein/termine/';
}

const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

/** Kurztitel wie im Kalender: „1. Herren: Eintracht Berssen – SV Gegner (Punktspiel) 3:1“. */
export function summary(e: Event): string {
  if (e.kind === 'spiel' && e.opponent) {
    const us = 'Eintracht Berssen';
    const pairing = e.home === false ? `${e.opponent} – ${us}` : `${us} – ${e.opponent}`;
    const res = e.result ? ` ${e.home === false ? `${e.result[1]}:${e.result[0]}` : `${e.result[0]}:${e.result[1]}`}` : '';
    return `${e.bereich}: ${pairing} (${e.title})${res}`;
  }
  return `${e.bereich}: ${e.title}`;
}

/** Text ohne HTML für Beschreibungen. */
export function plain(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|li|h\d)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function describe(e: Event, link: string): string {
  const lines: string[] = [];
  if (e.kind === 'spiel' && e.home !== undefined) lines.push(e.home ? 'Heimspiel' : 'Auswärtsspiel');
  if (e.detail) lines.push(`Sätze: ${e.detail}`);
  if (e.bodyHtml) lines.push(plain(e.bodyHtml));
  lines.push(`Mehr: ${link}`);
  return lines.join('\n');
}

// ---------- iCalendar ----------

/** Text-Werte nach RFC 5545 maskieren. */
export const icsEscape = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** Zeilen über 75 Byte falten (ohne UTF-8-Zeichen zu zerteilen). */
export function fold(line: string): string {
  const enc = new TextEncoder();
  const out: string[] = [];
  let cur = '';
  let bytes = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    const max = out.length ? 74 : 75; // Folgezeilen beginnen mit einem Leerzeichen
    if (bytes + n > max) {
      out.push(cur);
      cur = '';
      bytes = 0;
    }
    cur += ch;
    bytes += n;
  }
  out.push(cur);
  return out.join('\r\n ');
}

const compact = (date: string) => date.replace(/-/g, '');
const nextDay = (date: string) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};
const addHours = (date: string, time: string, h: number) => {
  // Lokale Zeit ohne Zeitzonenumrechnung weiterzählen (über Mitternacht hinaus)
  const d = new Date(`${date}T${time}:00Z`);
  d.setUTCHours(d.getUTCHours() + h);
  return d.toISOString().slice(0, 16).replace(/[-:]/g, '') + '00';
};
const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

const VTIMEZONE = [
  'BEGIN:VTIMEZONE', 'TZID:Europe/Berlin', 'X-LIC-LOCATION:Europe/Berlin',
  'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'TZNAME:CEST', 'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT',
  'BEGIN:STANDARD', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'TZNAME:CET', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD',
  'END:VTIMEZONE',
];

/** Dauer, wenn nur eine Anfangszeit bekannt ist. */
const HOURS = 2;

/**
 * Kalenderdatei bauen. `site` = absolute Adresse der Startseite inkl. Base-Pfad (für Links und UIDs),
 * `now` = Zeitstempel des Baus.
 */
export function toIcs(events: Event[], opts: { name: string; site: string; now: Date }): string {
  const site = opts.site.replace(/\/+$/, '');
  const host = new URL(site).host;
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//${SITE.name}//Termine//DE`, 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    `X-WR-CALNAME:${icsEscape(opts.name)}`, 'X-WR-TIMEZONE:Europe/Berlin',
    'REFRESH-INTERVAL;VALUE=DURATION:PT6H', 'X-PUBLISHED-TTL:PT6H',
    ...VTIMEZONE,
  ];
  for (const e of events) {
    const link = `${site}${pageFor(e.bereich)}`;
    lines.push('BEGIN:VEVENT', `UID:${e.id}@${host}`, `DTSTAMP:${stamp(opts.now)}`);
    if (e.time) {
      lines.push(`DTSTART;TZID=Europe/Berlin:${compact(e.date)}T${e.time.replace(':', '')}00`);
      lines.push(`DTEND;TZID=Europe/Berlin:${e.end?.includes('T') ? `${e.end.replace(/[-:]/g, '')}00` : addHours(e.date, e.time, HOURS)}`);
    } else {
      lines.push(`DTSTART;VALUE=DATE:${compact(e.date)}`, `DTEND;VALUE=DATE:${compact(e.end ?? nextDay(e.date))}`);
    }
    lines.push(`SUMMARY:${icsEscape(summary(e))}`);
    if (e.place) lines.push(`LOCATION:${icsEscape(e.place)}`);
    lines.push(`DESCRIPTION:${icsEscape(describe(e, link))}`, `URL:${link}`, `CATEGORIES:${icsEscape(e.bereich)}`, 'TRANSP:OPAQUE', 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

// ---------- RSS ----------

/** Titel für Feedreader: „Sa 20.12.2026, 15:00 · 1. Herren gegen SV Gegner“. */
export function rssTitle(e: Event): string {
  const [y, m, d] = e.date.split('-').map(Number);
  const wd = WD[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  const when = `${wd} ${d}.${m}.${y}${e.time ? `, ${e.time} Uhr` : ''}`;
  const what = e.kind === 'spiel' && e.opponent ? `${e.bereich} ${e.home === false ? 'bei' : 'gegen'} ${e.opponent} (${e.title})` : `${e.bereich}: ${e.title}`;
  const res = e.result ? ` – ${e.result[0]}:${e.result[1]}` : '';
  return `${when} · ${what}${res}`;
}

export function rssItem(e: Event, site: string) {
  const link = `${site.replace(/\/+$/, '')}${pageFor(e.bereich)}`;
  return {
    title: rssTitle(e),
    link,
    description: describe(e, link).replace(/\n/g, '<br>'),
    categories: [e.bereich],
    // Feste Kennung, damit Änderungen (Uhrzeit, Ergebnis) nicht als neuer Eintrag erscheinen
    customData: `<guid isPermaLink="false">${`${e.id}@${new URL(site).host}`.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</guid>`,
  };
}
