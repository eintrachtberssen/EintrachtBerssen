// Spielplan und Tabelle von meinspielplan.de (z. B. Volleyball-Hobbyliga).
// Die Seite wird beim Bauen abgerufen und ausgewertet – der tägliche Neubau hält sie aktuell.
// Klappt der Abruf nicht, zeigt die Teamseite nur einen Link zum Spielplan (der Bau bricht nicht ab).

export type MspMatch = {
  nr: number;
  /** Datum als YYYY-MM-DD */
  date: string;
  time: string;
  venue: string;
  home: string;
  away: string;
  /** Satzergebnisse aus Sicht der Heimmannschaft, z. B. [[25, 11], [25, 10]] */
  sets: [number, number][];
  /** Ballpunkte gesamt */
  points?: [number, number];
  /** Endstand in Sätzen */
  result?: [number, number];
  note?: string;
};

export type MspRow = {
  rank: number;
  team: string;
  played: number;
  won: number;
  lost: number;
  sets: [number, number];
  balls: [number, number];
  points: number;
};

export type MspPlan = {
  url: string;
  title?: string;
  updated?: string;
  matches: MspMatch[];
  table: MspRow[];
};

const PLAN_URL = /^https:\/\/(www\.)?meinspielplan\.de\/plan\/([A-Za-z0-9]+)\/?$/;

/** Nur echte Spielplan-Adressen von meinspielplan.de, normalisiert ohne Parameter. */
export function normalizePlanUrl(input: string | null | undefined): string | undefined {
  const s = (input ?? '').trim().replace(/[?#].*$/, '');
  const m = PLAN_URL.exec(s);
  return m ? `https://www.meinspielplan.de/plan/${m[2]}` : undefined;
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', shy: '' };

function text(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (all, e: string) => {
      if (e[0] === '#') return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
      return ENTITIES[e.toLowerCase()] ?? all;
    })
    .replace(/\u00ad/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const pair = (a: string, b: string): [number, number] => [Number(a), Number(b)];

/** Alle Spiele aus der Übersichtsseite eines Plans. */
export function parseMatches(html: string): MspMatch[] {
  const rows = html.split('<tr id="match_').slice(1).map((r) => r.split('</tr>')[0]);
  const out: MspMatch[] = [];
  for (const r of rows) {
    const nr = /dates_matchcount">(\d+)/.exec(r)?.[1];
    const date = /match_date">\s*\w+\.,\s*(\d{2})\.(\d{2})\.(\d{4})/.exec(r);
    const teams = [...r.matchAll(/team_name_inner">([\s\S]*?)<\/div>/g)].map((m) => text(m[1]));
    if (!nr || !date || teams.length < 2) continue;
    const time = /match_time">([^<]*)/.exec(r)?.[1].trim() ?? '';
    const venue = text(/class="[^"]*\bcell_2\b[^"]*\bshow_notmobile\b[^"]*"[^>]*>([\s\S]*?)<\/td>/.exec(r)?.[1] ?? '');
    const sets = [...r.matchAll(/result_\w+">(\d+)<\/span>(?:&nbsp;|\s)*<b>:<\/b>(?:&nbsp;|\s)*<span class="result_\w+">(\d+)/g)].map((m) => pair(m[1], m[2]));
    const sums = [...r.matchAll(/dates_match_points">\s*(\d+)\s*<b>:<\/b>\s*(\d+)/g)].map((m) => pair(m[1], m[2]));
    const note = /icon-info"><\/span>([^<]+)/.exec(r)?.[1].trim();
    out.push({
      nr: Number(nr),
      date: `${date[3]}-${date[2]}-${date[1]}`,
      time,
      venue,
      home: teams[0],
      away: teams[1],
      sets,
      points: sums.length === 2 ? sums[0] : undefined,
      result: sums.length === 2 ? sums[1] : undefined,
      note: note || undefined,
    });
  }
  return out;
}

/** Tabelle von der Seite „?a=table“. */
export function parseTable(html: string): MspRow[] {
  const blocks = html.split(/<td class="team_number">/).slice(1);
  const val = (b: string, cls: string) => text(new RegExp(`groupstage_values_inner\\s+${cls}"><div[^>]*>([^<]*)<`).exec(b)?.[1] ?? '');
  const two = (s: string): [number, number] => {
    const m = /(\d+)\s*:\s*(\d+)/.exec(s);
    return m ? pair(m[1], m[2]) : [0, 0];
  };
  const rows: MspRow[] = [];
  for (const b of blocks) {
    const rank = Number(/^\s*(\d+)/.exec(b)?.[1]);
    const team = text(/team_name_inner">([\s\S]*?)<\/div>/.exec(b)?.[1] ?? '');
    if (!rank || !team) continue;
    rows.push({
      rank,
      team,
      played: Number(val(b, 'value_matches')) || 0,
      won: Number(val(b, 'value_winner')) || 0,
      lost: Number(val(b, 'value_loses')) || 0,
      sets: two(val(b, 'value_sets_sum')),
      balls: two(val(b, 'value_sum')),
      points: Number(val(b, 'value_points')) || 0,
    });
  }
  return rows;
}

const MONTHS = ['januar', 'februar', 'märz', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'dezember'];

/** „Aktualisiert am Mittwoch, 9. Dezember 2026 um 12:43 Uhr“ → „09.12.2026, 12:43 Uhr“ */
export function parseUpdated(html: string): string | undefined {
  const m = /Aktualisiert am\s+\w+,\s*(\d{1,2})\.\s*([A-Za-zäÄ]+)\s+(\d{4})[\s\S]{0,40}?(\d{1,2}:\d{2})/.exec(text(html));
  if (!m) return undefined;
  const mon = MONTHS.indexOf(m[2].toLowerCase()) + 1;
  return mon ? `${m[1].padStart(2, '0')}.${String(mon).padStart(2, '0')}.${m[3]}, ${m[4]} Uhr` : undefined;
}

export function parseTitle(html: string): string | undefined {
  const t = /<title>([^<]*)<\/title>/.exec(html)?.[1];
  return t ? text(t).replace(/\s*-\s*meinSpielplan\.de\s*$/i, '') || undefined : undefined;
}

export function parsePlan(url: string, overviewHtml: string, tableHtml: string): MspPlan {
  return { url, title: parseTitle(overviewHtml), updated: parseUpdated(overviewHtml), matches: parseMatches(overviewHtml), table: parseTable(tableHtml) };
}

/** Spiele einer Mannschaft, nach Datum sortiert. */
export function teamMatches(plan: MspPlan, team: string): MspMatch[] {
  return plan.matches
    .filter((m) => m.home === team || m.away === team)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}

const cache = new Map<string, Promise<MspPlan | undefined>>();

const UA = 'EintrachtBerssen-Homepage/1.0 (+https://eintracht-berssen.de)';

/**
 * meinspielplan.de fragt beim ersten Besuch die Zeitzone ab (der Browser schickt sie an /tz.html
 * und lädt neu) – vorher kommt nur ein leeres Seitengerüst. Das machen wir hier genauso.
 */
async function session(): Promise<string> {
  const res = await fetch('https://www.meinspielplan.de/tz.html', {
    method: 'POST',
    body: new URLSearchParams({ tz: 'Europe/Berlin' }),
    headers: { 'user-agent': UA },
    signal: AbortSignal.timeout(20_000),
  });
  return res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
}

async function get(url: string, cookie: string): Promise<string> {
  const res = await fetch(url, { signal: AbortSignal.timeout(20_000), headers: { 'user-agent': UA, cookie } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

/** Plan beim Bauen laden. Fehler → undefined (mit Warnung im Build-Log). */
export function loadPlan(input: string | null | undefined): Promise<MspPlan | undefined> {
  const url = normalizePlanUrl(input);
  if (!url) return Promise.resolve(undefined);
  if (!cache.has(url)) {
    cache.set(
      url,
      session()
        .then((cookie) => Promise.all([get(url, cookie), get(`${url}?a=table`, cookie)]))
        .then(([o, t]) => {
          const plan = parsePlan(url, o, t);
          if (!plan.matches.length) throw new Error('keine Spiele gefunden – hat sich die Seite geändert?');
          return plan;
        })
        .catch((e) => {
          console.warn(`[meinspielplan] ${url} konnte nicht geladen werden: ${e instanceof Error ? e.message : e}`);
          return undefined;
        }),
    );
  }
  return cache.get(url)!;
}
