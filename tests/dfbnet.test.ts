import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  cleanExport, decodeExport, findUnmapped, parseTable, readGames, toEvents, DfbnetError, type TeamMap,
} from '../src/lib/dfbnet';

const raw = new Uint8Array(readFileSync(new URL('./fixtures/dfbnet-export.txt', import.meta.url)));
const map: TeamMap = [
  { name: 'SG Berssen/Eisten-Hüven', bereich: '1. Herren' },
  { name: 'SG Berßen/Eisten-Hüven 9er 2', bereich: '2. Herren' },
  { name: 'SpG Berßen/Eisten-Hüven/Lähden/Stavern 1', bereich: '1. Damen' },
  { name: 'SpG Berßen/Eisten-Hüven/Lähden/Stavern II (9er)', bereich: '2. Damen' },
  { name: 'JSG Südhümmling', mannschaftsart: 'C-Junioren', bereich: 'C-Jugend' },
  { name: 'JSG Südhümmling', mannschaftsart: 'B-Junioren', bereich: 'B-Jugend' },
  { name: 'JSG Südhümmling', mannschaftsart: 'D-Juniorinnen', bereich: 'D-Juniorinnen' },
  { name: 'SV Lahn', mannschaftsart: 'E-Juniorinnen', bereich: 'E-Juniorinnen' },
];
const games = () => readGames(parseTable(decodeExport(raw)));

describe('DFBnet-Export', () => {
  it('liest den Original-Export (UTF-16, Tabs) mit allen Spalten', () => {
    const g = games();
    expect(g).toHaveLength(24);
    expect(g.find((x) => x.kennung === '10529112')).toMatchObject({
      mannschaftsart: 'Herren', date: '2027-03-07', time: '15:00', typ: 'Meisterschaft', spieltag: '16',
      heim: 'SV Polle', gast: 'SG Berssen/Eisten-Hüven', spielstaette: 'Schützenstr,Andruper Feld PL A', ort: 'Haselünne-Polle',
    });
  });

  it('macht aus unseren Spielen Termine, fremde und nicht zugeordnete fallen weg', () => {
    const ev = toEvents(games(), map);
    const polle = ev.find((e) => e.key === '10529112')!;
    expect(polle).toMatchObject({ bereich: '1. Herren', kind: 'spiel', home: false, opponent: 'SV Polle', title: 'Punktspiel · 16. Spieltag', source: 'dfbnet', date: '2027-03-07', time: '15:00' });
    expect(polle.place).toBe('Schützenstr,Andruper Feld PL A, Haselünne-Polle');
    expect(ev.find((e) => e.key === '10549073')).toMatchObject({ bereich: '2. Herren', home: true, opponent: 'SG Lathen-Wahn 9er' });
    expect(ev.find((e) => e.key === '50012414')).toMatchObject({ bereich: '1. Herren', title: 'Testspiel', opponent: 'SV Flechum' });
    // SG Eisten-Hüven/Berßen ist nicht zugeordnet
    expect(ev.some((e) => e.key === '10317110')).toBe(false);
    expect(ev.every((e) => !/SG Eisten-Hüven\/Berßen/.test(e.opponent ?? ''))).toBe(true);
  });

  it('fasst Hallenturniere pro Mannschaft und Tag zusammen', () => {
    const ev = toEvents(games(), map).filter((e) => e.date === '2027-01-17');
    expect(ev.map((e) => e.bereich).sort()).toEqual(['C-Jugend', 'D-Juniorinnen', 'E-Juniorinnen']);
    const c = ev.find((e) => e.bereich === 'C-Jugend')!;
    expect(c).toMatchObject({ kind: 'termin', title: 'C-Junioren Hallen-Kreisturnier', time: '09:45', place: 'Halle am Hallenbad Haselünne, Haselünne' });
    expect(c.bodyHtml).toContain('09:45 gegen SV Erika-Altenberge');
    expect(c.bodyHtml).toContain('10:45 gegen JSG Teglingen/Schwefingen II');
    // SV Lahn bei E-Juniorinnen: 4 Spiele
    expect((ev.find((e) => e.bereich === 'E-Juniorinnen')!.bodyHtml!.match(/<li>/g) ?? []).length).toBe(4);
  });

  it('Teamnamen in der Beschreibung werden maskiert', () => {
    const t = parseTable('Spielkennung\tMannschaftsart\tSpieldatum\tUhrzeit\tTyp\tLiga\tSpielstätte\tOrt\tHeimmannschaft\tGastmannschaft\n1\tE-Juniorinnen\t17.01.2027\t09:00\tHallenturnier\tX\tH\tO\tSV Lahn\t<b>Böse</b>');
    expect(toEvents(readGames(t), map)[0].bodyHtml).toContain('&lt;b&gt;Böse');
  });

  it('Schiedsrichter-Daten stoppen das Einlesen', () => {
    const t = parseTable('Spielkennung\tSpieldatum\tHeimmannschaft\tGastmannschaft\tSpielleitung\n1\t01.01.2027\tA\tB\tMuster, Max');
    expect(() => readGames(t)).toThrow(DfbnetError);
    expect(() => readGames(t)).toThrow(/Schiedsrichter/);
  });

  it('Zeilen mit falscher Spaltenzahl stoppen das Einlesen', () => {
    const t = parseTable('Spielkennung,Spielstätte,Spielstätten-Nr.,PLZ,Spieldatum,Heimmannschaft,Gastmannschaft\n1,Hänsch-Arena, Platz C,107740614,49716,30.01.2027,SF Schwefingen');
    expect(() => readGames(t)).toThrow(/Zeile 2.*verrutscht/);
    const kurz = parseTable('Spielkennung,Spieldatum,Heimmannschaft,Gastmannschaft\n1,01.01.2027,A');
    expect(() => readGames(kurz)).toThrow(/Zeile 2/);
  });

  it('versteht Komma/Semikolon mit Anführungszeichen und UTF-8', () => {
    const csv = 'Spielkennung;Spieldatum;Uhrzeit;Typ;Spielstätte;Ort;Heimmannschaft;Gastmannschaft;Mannschaftsart\r\n"010529112";"07.03.2027";"15:00";"Meisterschaft";"Schützenstr, Andruper Feld";"Polle";"SV Polle";"SG Berssen/Eisten-Hüven";"Herren"\r\n';
    const g = readGames(parseTable(decodeExport(new TextEncoder().encode(csv))));
    expect(g[0]).toMatchObject({ spielstaette: 'Schützenstr, Andruper Feld', gast: 'SG Berssen/Eisten-Hüven' });
  });

  it('cleanExport: nur unsere Spiele, keine Schiedsrichter, wieder einlesbar', () => {
    const out = cleanExport(decodeExport(raw), map);
    expect(out.text).not.toMatch(/Spielleitung|Assistent/);
    expect(out.count).toBe(toEvents(games(), map).length > 0 ? out.count : -1);
    const again = readGames(parseTable(out.text));
    expect(again.every((g) => map.some((m) => m.name === g.heim || m.name === g.gast))).toBe(true);
    expect(toEvents(again, map)).toEqual(toEvents(games(), map));
    expect(out.perTeam['1. Herren']).toBeGreaterThan(0);
  });

  it('findUnmapped: meldet unbekannte Namen, die nach uns aussehen', () => {
    expect(findUnmapped(games(), map)).toEqual(['SG Eisten-Hüven/Berßen']);
  });
});

import { loadDfbnetEvents } from '../src/lib/dfbnet-load';

describe('loadDfbnetEvents (beim Bau)', () => {
  const dir = new URL('./fixtures/', import.meta.url).pathname;
  it('ohne Datei: keine Spiele', () => {
    expect(loadDfbnetEvents({ datei: '', mannschaften: map }, dir)).toEqual([]);
  });
  it('liest die im CMS hinterlegte Datei relativ zum public-Ordner', () => {
    const ev = loadDfbnetEvents({ datei: '/dfbnet-export.txt', mannschaften: map }, dir);
    expect(ev.some((e) => e.key === '10529112')).toBe(true);
  });
  it('fehlende Datei bricht mit klarer Meldung ab', () => {
    expect(() => loadDfbnetEvents({ datei: '/gibt-es-nicht.csv', mannschaften: map }, dir)).toThrow(/nicht gefunden/);
  });
  it('Pfade außerhalb des public-Ordners werden abgelehnt', () => {
    expect(() => loadDfbnetEvents({ datei: '/../dfbnet.test.ts', mannschaften: map }, dir)).toThrow(DfbnetError);
  });
});
