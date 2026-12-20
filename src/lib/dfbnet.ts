// Spielplan-Export aus DFBnet lesen – beim Bau (Datei aus dem CMS) und im Browser (Vorbereitungs-Seite).
// Die Rohdatei enthält Schiedsrichter-Namen und Ausweisnummern: sie darf nie ins (öffentliche) Repo.
// Darum: cleanExport() bereinigt im Browser, readGames() verweigert Dateien mit Schiedsrichter-Daten.
import type { Bereich } from '../data/tags';
import type { Event } from './termine';

export class DfbnetError extends Error {}

export type TeamMap = { name: string; mannschaftsart?: string; bereich: Bereich | string }[];

export type DfbGame = {
  /** Spielkennung ohne führende Nullen (Excel entfernt sie gern) */
  kennung: string;
  mannschaftsart: string;
  /** YYYY-MM-DD */
  date: string;
  time: string;
  typ: string;
  liga: string;
  spieltag: string;
  spielstaette: string;
  ort: string;
  heim: string;
  gast: string;
};

/** Bytes → Text: Original-Export ist UTF-16 mit BOM, Excel speichert UTF-8 oder Windows-1252. */
export function decodeExport(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes.subarray(2));
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes.subarray(2));
  if (bytes.length > 3 && bytes[1] === 0 && bytes[3] === 0) return new TextDecoder('utf-16le').decode(bytes);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes).replace(/^\uFEFF/, '');
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

export type Table = { header: string[]; rows: { line: number; cells: string[] }[] };

/** Tabelle aus Text: Trennzeichen Tab, Semikolon oder Komma (in dieser Reihenfolge), Anführungszeichen erlaubt. */
export function parseTable(text: string): Table {
  const t = text.replace(/^\uFEFF/, '');
  const first = t.split(/\r?\n/, 1)[0];
  const sep = first.includes('\t') ? '\t' : first.includes(';') ? ';' : ',';
  const records: { line: number; cells: string[] }[] = [];
  let cells: string[] = [];
  let cell = '';
  let quoted = false;
  let line = 1;
  let start = 1;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (quoted) {
      if (c === '"' && t[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else { if (c === '\n') line++; cell += c; }
    } else if (c === '"' && cell === '') quoted = true;
    else if (c === sep) { cells.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++;
      cells.push(cell);
      records.push({ line: start, cells });
      cells = []; cell = ''; line++; start = line;
    } else cell += c;
  }
  if (cell !== '' || cells.length) { cells.push(cell); records.push({ line: start, cells }); }
  const nonEmpty = records.filter((r) => r.cells.some((x) => x.trim() !== ''));
  const [head, ...rows] = nonEmpty;
  return { header: (head?.cells ?? []).map((h) => h.trim()), rows };
}

const REFEREE = /^(Spielleitung|Assistent|Schiedsrichter)/i;

/** Spiele aus der Tabelle. Bricht mit DfbnetError ab, wenn die Datei kaputt ist oder Schiedsrichter-Daten enthält. */
export function readGames(table: Table, { allowReferees = false } = {}): DfbGame[] {
  const { header, rows } = table;
  const idx = (name: string) => header.indexOf(name);
  for (const req of ['Spielkennung', 'Spieldatum', 'Heimmannschaft', 'Gastmannschaft']) {
    if (idx(req) < 0) throw new DfbnetError(`Spalte „${req}“ fehlt – ist das ein Spielplan-Export aus DFBnet?`);
  }
  const k = idx('Spielkennung');
  // Der Export hat zwei Spalten „Typ“: Platz-Typ und – nach der Spielkennung – die Spielart
  const typIdx = header.findIndex((h, i) => h === 'Typ' && i > k);
  const refCols = header.map((h, i) => (REFEREE.test(h) ? i : -1)).filter((i) => i >= 0);
  const out: DfbGame[] = [];
  for (const { line, cells } of rows) {
    if (cells.length !== header.length && !(cells.length > header.length && cells.slice(header.length).every((c) => c === ''))) {
      throw new DfbnetError(`Zeile ${line} hat ${cells.length} statt ${header.length} Spalten – die Datei wurde beim Bearbeiten beschädigt. Bitte die unveränderte DFBnet-Datei über die Vorbereitungs-Seite bereinigen.`);
    }
    if (!allowReferees && refCols.some((i) => cells[i]?.trim())) {
      throw new DfbnetError('Die Datei enthält Schiedsrichter-Daten. Bitte über die Vorbereitungs-Seite bereinigen und die hochgeladene Datei im CMS löschen.');
    }
    const get = (name: string) => (idx(name) >= 0 ? cells[idx(name)].trim() : '');
    // Verrutschte Spalten erkennen (Excel-CSV ohne Anführungszeichen schneidet Zeilen ab, die Spaltenzahl stimmt dann trotzdem)
    const shape: [string, RegExp][] = [['Spieldatum', /^\d{1,2}\.\d{1,2}\.\d{4}$/], ['Uhrzeit', /^(\d{1,2}:\d{2})?$/], ['PLZ', /^(\d{4,5})?$/], ['Spielstätten-Nr.', /^\d*$/]];
    const bad = shape.find(([n, re]) => idx(n) >= 0 && !re.test(get(n)));
    if (bad) throw new DfbnetError(`Zeile ${line}: In der Spalte „${bad[0]}“ steht „${get(bad[0])}“ – die Spalten sind verrutscht, die Datei wurde beim Bearbeiten beschädigt. Bitte die unveränderte DFBnet-Datei über die Vorbereitungs-Seite bereinigen.`);
    const d = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(get('Spieldatum'));
    if (!d) throw new DfbnetError(`Zeile ${line}: Datum „${get('Spieldatum')}“ nicht lesbar.`);
    out.push({
      kennung: get('Spielkennung').replace(/^0+(?=.)/, ''),
      mannschaftsart: get('Mannschaftsart'),
      date: `${d[3]}-${d[2].padStart(2, '0')}-${d[1].padStart(2, '0')}`,
      time: get('Uhrzeit'),
      typ: typIdx >= 0 ? cells[typIdx].trim() : '',
      liga: get('Liga'),
      spieltag: get('Sptg.'),
      spielstaette: get('Spielstätte'),
      ort: get('Ort'),
      heim: get('Heimmannschaft'),
      gast: get('Gastmannschaft'),
    });
  }
  return out;
}

const norm = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase();

function team(name: string, art: string, map: TeamMap) {
  const n = norm(name);
  return map.find((m) => norm(m.name) === n && (!m.mannschaftsart?.trim() || norm(m.mannschaftsart) === norm(art)));
}

/** Unsere Seite eines Spiels (Heim zuerst, falls beide Mannschaften zu uns gehören). */
function ours(g: DfbGame, map: TeamMap) {
  const h = team(g.heim, g.mannschaftsart, map);
  if (h) return { bereich: h.bereich as Bereich, home: true, opponent: g.gast };
  const a = team(g.gast, g.mannschaftsart, map);
  if (a) return { bereich: a.bereich as Bereich, home: false, opponent: g.heim };
  return undefined;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const isTurnier = (g: DfbGame) => /hallen/i.test(g.typ);
const place = (g: DfbGame) => [g.spielstaette, g.ort].filter(Boolean).join(', ') || undefined;
function title(g: DfbGame) {
  if (/meisterschaft/i.test(g.typ)) return `Punktspiel${g.spieltag ? ` · ${g.spieltag}. Spieltag` : ''}`;
  if (/freundschaft/i.test(g.typ)) return 'Testspiel';
  if (/pokal/i.test(g.typ)) return 'Pokalspiel';
  return g.typ || 'Spiel';
}

/** Spiele unserer Mannschaften als Termine; Hallenturniere pro Mannschaft und Tag zusammengefasst. */
export function toEvents(games: DfbGame[], map: TeamMap): Event[] {
  const events: Event[] = [];
  const turniere = new Map<string, { e: Event; lines: string[] }>();
  for (const g of games) {
    const o = ours(g, map);
    if (!o) continue;
    if (isTurnier(g)) {
      const id = `dfb-turnier-${o.bereich}-${g.date}`;
      let t = turniere.get(id);
      if (!t) {
        t = { e: { id, date: g.date, time: g.time || undefined, title: g.liga || 'Hallenturnier', bereich: o.bereich, kind: 'termin', place: place(g), source: 'dfbnet' }, lines: [] };
        turniere.set(id, t);
        events.push(t.e);
      }
      if (g.time && (!t.e.time || g.time < t.e.time)) t.e.time = g.time;
      t.lines.push(`${g.time ? `${esc(g.time)} ` : ''}gegen ${esc(o.opponent)}`);
      continue;
    }
    events.push({
      id: `dfb-${g.kennung}`, key: g.kennung, date: g.date, time: g.time || undefined, title: title(g), bereich: o.bereich,
      kind: 'spiel', opponent: o.opponent, home: o.home, place: place(g), source: 'dfbnet',
    });
  }
  for (const { e, lines } of turniere.values()) e.bodyHtml = `<ul>${lines.sort().map((l) => `<li>${l}</li>`).join('')}</ul>`;
  return events;
}

/** Namen, die nach uns aussehen (Berßen/Berssen bzw. bekannte Namen in anderer Altersklasse), aber nicht zugeordnet sind. */
export function findUnmapped(games: DfbGame[], map: TeamMap): string[] {
  const known = new Set(map.map((m) => norm(m.name)));
  const found = new Set<string>();
  for (const g of games) {
    for (const n of [g.heim, g.gast]) {
      if (team(n, g.mannschaftsart, map)) continue;
      if (/ber(ß|ss)en/i.test(n)) found.add(n);
      else if (known.has(norm(n)) && ours(g, map) === undefined) found.add(`${n} (${g.mannschaftsart})`);
    }
  }
  return [...found];
}

/** Spalten der bereinigten Datei – mehr braucht die Website nicht. */
export const CLEAN_COLUMNS = ['Spielkennung', 'Mannschaftsart', 'Spieldatum', 'Uhrzeit', 'Typ', 'Liga', 'Sptg.', 'Spielstätte', 'Ort', 'Heimmannschaft', 'Gastmannschaft'] as const;

/** Rohexport → saubere Tab-Datei nur mit unseren Spielen und ohne Schiedsrichter. */
export function cleanExport(text: string, map: TeamMap) {
  const games = readGames(parseTable(text), { allowReferees: true });
  const mine = games.filter((g) => ours(g, map));
  const cell = (s: string) => s.replace(/[\t\r\n]+/g, ' ');
  const lines = [CLEAN_COLUMNS.join('\t')];
  for (const g of mine) {
    const [y, m, d] = g.date.split('-');
    lines.push([g.kennung, g.mannschaftsart, `${d}.${m}.${y}`, g.time, g.typ, g.liga, g.spieltag, g.spielstaette, g.ort, g.heim, g.gast].map(cell).join('\t'));
  }
  const perTeam: Record<string, number> = {};
  for (const g of mine) { const b = ours(g, map)!.bereich; perTeam[b] = (perTeam[b] ?? 0) + 1; }
  return { text: `${lines.join('\r\n')}\r\n`, count: mine.length, total: games.length, perTeam, unmapped: findUnmapped(games, map) };
}
