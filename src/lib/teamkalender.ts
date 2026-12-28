// Kalender einer Mannschaft (Alte Herren, Nextcloud) beim Bauen lesen: Termine, Spiele mit Ergebnis und Training.
// Repo, Bau-Protokoll und Website sind öffentlich – deshalb nur Titel, Zeit, Ort und Ergebnis übernehmen und
// weder die Adresse noch Inhalte ins Protokoll schreiben (auch nicht über Fehlermeldungen von fetch).
import { createHash } from 'node:crypto';
import ICAL from 'ical.js';
import type { Bereich } from '../data/tags';
import { yearOf, type Event } from './termine';

export type Kalender = { events: Event[]; trainings: Event[] };
/** skipped: Einträge, die bewusst nicht erscheinen (privat, vertraulich, abgesagt, ohne Titel) */
type Gelesen = Kalender & { skipped: number };

/**
 * https-Adresse der Kalenderdatei. Der öffentliche Link von Nextcloud (…/apps/calendar/p/<Kennung>) zeigt eine
 * Webseite und wird in den Abonnement-Link (…/public-calendars/<Kennung>?export) übersetzt.
 */
export function normalizeKalenderUrl(input: string | null | undefined): string | undefined {
  const s = (input ?? '').trim().replace(/^webcals?:/i, 'https:');
  if (!/^https:\/\//i.test(s) || !URL.canParse(s)) return undefined;
  const page = /^(https:\/\/[^?#]*?)(?:\/index\.php)?\/apps\/calendar\/p\/([^/?#]+)/i.exec(s);
  if (page) return `${page[1]}/remote.php/dav/public-calendars/${page[2]}?export`;
  if (/\/remote\.php\/dav\/public-calendars\/[^/?#]+\/?$/.test(s)) return `${s}?export`;
  return s;
}

export type Eintrag = Pick<Event, 'kind' | 'title' | 'opponent' | 'home' | 'result'> & { training: boolean };

/** Heimspiel, wenn der Ort in Berßen liegt (auch „Berssen“ oder „Klein Berßen“). */
const HOME = /ber(?:ss|ß)en/i;

/**
 * Titel, Notiz und Ort deuten: „Spiel gg. SV Lahn“, „SV Lahn (H)“, „Testspiel bei SV Lahn“, Notiz „Ergebnis: 3:1“
 * (eigene Tore zuerst). Heim/Auswärts: erst Angabe im Titel, sonst der Ort.
 */
export function parseEintrag(rawTitle: string, notes: string, place = ''): Eintrag {
  const marker = /\s*\((h|heim|a|auswärts)\)\s*$/i.exec(rawTitle);
  const name = (marker ? rawTitle.slice(0, marker.index) : rawTitle).trim();
  const training = { kind: 'termin' as const, title: name, training: true };
  const termin = { ...training, training: false };
  if (/turnier|cup\b/i.test(name)) return termin;

  const score = /\b(?:end)?ergebnis\s*:?\s*(\d{1,2})\s*[:–-]\s*(\d{1,2})(?!\d)/i.exec(notes);
  // „gg. X“, „Testspiel bei X“ – aber nicht „Grillabend bei Hans“
  const game = /^(?:([\p{L}-]*spiel)\s*:?\s*)?(?:(gegen|gg\.?|bei)\s+)?(\S.*)$/iu.exec(name);
  if (game && (marker || score || game[2])) {
    const home = marker ? /^h/i.test(marker[1]) : game[2]?.toLowerCase() === 'bei' ? false : place.trim() ? HOME.test(place) : undefined;
    return {
      kind: 'spiel',
      title: game[1] ?? 'Spiel',
      opponent: game[3],
      home,
      result: score ? [Number(score[1]), Number(score[2])] : undefined,
      training: false,
    };
  }
  return /training(?!slager)/i.test(name) ? training : termin;
}

const BERLIN = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin', dateStyle: 'short', timeStyle: 'short' });
const two = (n: number) => String(n).padStart(2, '0');

/** Deutsche Ortszeit; Angaben ohne (bekannte) Zeitzone gelten schon als deutsche Zeit. */
function local(t: ICAL.Time): { date: string; time?: string } {
  const date = `${t.year}-${two(t.month)}-${two(t.day)}`;
  if (t.isDate) return { date };
  if (t.zone === ICAL.Timezone.localTimezone) return { date, time: `${two(t.hour)}:${two(t.minute)}` };
  const [d, time] = BERLIN.format(t.toJSDate()).split(' ');
  return { date: d, time };
}

/** So weit in die Zukunft werden Serientermine (Training) aufgelöst. */
const MONTHS_AHEAD = 12;
/** Notbremse für endlose Serien (wöchentlich rund 60 Jahre). */
const MAX_OCCURRENCES = 3000;

/** Kalenderdatei auswerten. Kaputte Einträge werden einzeln ausgelassen. */
export function parseKalender(ics: string, bereich: Bereich, now: Date = new Date()): Gelesen {
  const out: Gelesen = { events: [], trainings: [], skipped: 0 };
  const limit = new Date(now);
  limit.setUTCMonth(limit.getUTCMonth() + MONTHS_AHEAD);

  const add = (item: ICAL.Event, start: ICAL.Time, end: ICAL.Time | null, key: string) => {
    const prop = (n: string) => String(item.component.getFirstPropertyValue(n) ?? '').trim();
    if (/^(PRIVATE|CONFIDENTIAL)$/i.test(prop('class')) || /^CANCELLED$/i.test(prop('status')) || !prop('summary')) {
      out.skipped++;
      return;
    }
    const { training, ...eintrag } = parseEintrag(prop('summary'), prop('description'), prop('location'));
    const from = local(start);
    const to = end && end.compare(start) > 0 ? local(end) : undefined;
    (training ? out.trainings : out.events).push({
      // Kennung aus dem Kalender nicht veröffentlichen (kann Servernamen enthalten), aber über alle Läufe gleich halten
      id: `ah-${createHash('sha256').update(key).digest('hex').slice(0, 16)}`,
      ...from,
      end: to && (to.time ? `${to.date}T${to.time}` : to.date),
      ...eintrag,
      bereich,
      place: prop('location') || undefined,
      source: 'kalender',
    });
  };

  const series = new Map<string, ICAL.Component[]>();
  for (const c of new ICAL.Component(ICAL.parse(ics)).getAllSubcomponents('vevent')) {
    const uid = String(c.getFirstPropertyValue('uid') ?? c.toString());
    series.set(uid, [...(series.get(uid) ?? []), c]);
  }
  let broken = 0;
  for (const [uid, parts] of series) {
    try {
      const master = parts.find((c) => !c.hasProperty('recurrence-id'));
      const exceptions = parts.filter((c) => c !== master);
      const event = master && new ICAL.Event(master, { exceptions });
      if (!event?.isRecurring()) {
        for (const c of parts) {
          const e = new ICAL.Event(c);
          add(e, e.startDate, e.endDate, `${uid}|${c.getFirstPropertyValue('recurrence-id') ?? ''}`);
        }
        continue;
      }
      const it = event.iterator();
      for (let n = 0, next = it.next(); next && n < MAX_OCCURRENCES && next.toJSDate() <= limit; n++, next = it.next()) {
        const o = event.getOccurrenceDetails(next);
        add(o.item, o.startDate, o.endDate, `${uid}|${o.recurrenceId}`);
      }
    } catch {
      broken++;
    }
  }
  if (broken) warn(`${bereich}: ${broken} Einträge waren nicht lesbar und fehlen.`);
  return out;
}

/** Fehlertext ohne Adresse: fetch nennt sonst den Servernamen. */
function reason(e: unknown): string {
  if (e instanceof KalenderError) return e.message;
  const code = (e as { cause?: { code?: unknown } } | undefined)?.cause?.code;
  if (typeof code === 'string' && /^[A-Z0-9_]+$/.test(code)) return `keine Verbindung (${code})`;
  return e instanceof Error && e.name === 'TimeoutError' ? 'Zeitüberschreitung' : 'nicht lesbar';
}
class KalenderError extends Error {}

// In GitHub Actions als Warnung am Lauf anzeigen; der Befehl zählt nur am Zeilenanfang, Astro schreibt davor aber ohne Umbruch
const warn = (text: string) => console.warn(`${process.env.GITHUB_ACTIONS ? '\n::warning::' : ''}[kalender] ${text}`);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const ATTEMPTS = 3;

/** Kalender beim Bauen laden. Wirft nie: Ohne Kalender baut die Seite ohne diese Termine (mit Warnung). */
export async function loadKalender(
  input: string | null | undefined,
  bereich: Bereich,
  { fetch: load = fetch, pause = 3000, now = new Date() }: { fetch?: typeof fetch; pause?: number; now?: Date } = {},
): Promise<Kalender> {
  const none: Kalender = { events: [], trainings: [] };
  if (!input?.trim()) return none;
  const url = normalizeKalenderUrl(input);
  if (!url) {
    warn(`${bereich}: AH_KALENDER_URL ist keine gültige https-Adresse.`);
    return none;
  }
  let error: unknown;
  for (let i = 0; i < ATTEMPTS; i++) {
    if (i) await sleep(pause * i);
    try {
      const res = await load(url, { signal: AbortSignal.timeout(20_000), headers: { accept: 'text/calendar', 'user-agent': 'EintrachtBerssen-Homepage/1.0 (+https://eintracht-berssen.de)' } });
      if (!res.ok) throw new KalenderError(`HTTP ${res.status}`);
      const text = await res.text();
      if (!/^\uFEFF?\s*BEGIN:VCALENDAR/i.test(text)) throw new KalenderError('keine Kalenderdatei erhalten – stimmt der Abonnement-Link?');
      const { events, trainings, skipped } = parseKalender(text.replace(/^\uFEFF?\s*/, ''), bereich, now);
      const perYear = [...new Set(events.map((e) => yearOf(e.date)))].sort().map((y) => {
        const items = events.filter((e) => yearOf(e.date) === y);
        return `${y}: ${items.length} (davon ${items.filter((e) => e.kind === 'spiel').length} Spiele)`;
      });
      console.log(`[kalender] ${bereich} gelesen – Spiele und Termine ${perYear.join(', ') || 'keine'}; Training: ${trainings.length}; ausgelassen (privat, vertraulich, abgesagt, ohne Titel): ${skipped}`);
      return { events, trainings };
    } catch (e) {
      error = e;
    }
  }
  warn(`${bereich}: Kalender konnte nicht geladen werden (${reason(error)}). Die Seite wird ohne diese Termine gebaut.`);
  return none;
}
