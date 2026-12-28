import { describe, expect, it, vi } from 'vitest';
import { loadKalender, normalizeKalenderUrl, parseEintrag, parseKalender } from '../src/lib/teamkalender';

const NOW = new Date('2026-12-28T21:00:00Z');
const BERLIN = ['BEGIN:VTIMEZONE', 'TZID:Europe/Berlin', 'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'TZNAME:CEST', 'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT', 'BEGIN:STANDARD', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'TZNAME:CET', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD', 'END:VTIMEZONE'];
const ics = (...events: string[][]) => ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Test//DE', ...BERLIN, ...events.flatMap((e) => ['BEGIN:VEVENT', ...e, 'END:VEVENT']), 'END:VCALENDAR', ''].join('\r\n');
const at = (d: string) => `DTSTART;TZID=Europe/Berlin:${d}`;
const read = (...events: string[][]) => parseKalender(ics(...events), 'Alte Herren', NOW);

describe('Adresse des Kalenders', () => {
  const EXPORT = 'https://cloud.example.org/remote.php/dav/public-calendars/AbC123?export';
  it('nimmt Abonnement-Link, webcal und den öffentlichen Link von Nextcloud', () => {
    expect(normalizeKalenderUrl(` ${EXPORT}\n`)).toBe(EXPORT);
    expect(normalizeKalenderUrl('webcal://cloud.example.org/remote.php/dav/public-calendars/AbC123?export')).toBe(EXPORT);
    expect(normalizeKalenderUrl('https://cloud.example.org/remote.php/dav/public-calendars/AbC123/')).toBe('https://cloud.example.org/remote.php/dav/public-calendars/AbC123/?export');
    expect(normalizeKalenderUrl('https://cloud.example.org/apps/calendar/p/AbC123')).toBe(EXPORT);
    expect(normalizeKalenderUrl('https://example.org/nc/index.php/apps/calendar/p/AbC123/dayGridMonth/now')).toBe('https://example.org/nc/remote.php/dav/public-calendars/AbC123?export');
  });
  it('lässt andere Kalenderdateien unverändert und verwirft Unbrauchbares', () => {
    expect(normalizeKalenderUrl('https://example.org/team.ics?key=1')).toBe('https://example.org/team.ics?key=1');
    for (const bad of [undefined, '', '  ', 'kein link', 'http://example.org/a.ics', 'file:///etc/passwd']) expect(normalizeKalenderUrl(bad)).toBeUndefined();
  });
});

describe('Titel und Notiz deuten', () => {
  it('Spiele mit (H)/(A)', () => {
    expect(parseEintrag('SV Lahn (H)', '')).toMatchObject({ kind: 'spiel', title: 'Spiel', opponent: 'SV Lahn', home: true, training: false });
    expect(parseEintrag('SV Bokeloh (a)', '')).toMatchObject({ kind: 'spiel', opponent: 'SV Bokeloh', home: false });
    expect(parseEintrag('Stavern/Apeldorn (Heim)', '')).toMatchObject({ opponent: 'Stavern/Apeldorn', home: true });
    expect(parseEintrag('Testspiel gegen SV Lahn (A)', '')).toMatchObject({ title: 'Testspiel', opponent: 'SV Lahn', home: false });
  });
  it('Spiele mit „gegen“/„bei“', () => {
    expect(parseEintrag('Spiel gegen BW Lorup', '')).toMatchObject({ kind: 'spiel', opponent: 'BW Lorup', home: undefined });
    expect(parseEintrag('Freundschaftsspiel bei SV Börger', '')).toMatchObject({ title: 'Freundschaftsspiel', opponent: 'SV Börger', home: false });
    expect(parseEintrag('gegen SV Lahn', '')).toMatchObject({ kind: 'spiel', opponent: 'SV Lahn' });
  });
  it('Schreibweise der Mannschaft: „Spiel gg. …“, Heim/Auswärts aus dem Ort', () => {
    expect(parseEintrag('Spiel gg. SV Bokeloh', '', 'Berssen')).toMatchObject({ kind: 'spiel', title: 'Spiel', opponent: 'SV Bokeloh', home: true });
    expect(parseEintrag('Spiel gg. Schleper/Lehrte', 'Ergebnis: 1:2', 'Lehrte')).toMatchObject({ opponent: 'Schleper/Lehrte', home: false, result: [1, 2] });
    expect(parseEintrag('Spiel gg Lahn', '', 'Sportplatz Klein Berßen')).toMatchObject({ opponent: 'Lahn', home: true });
    expect(parseEintrag('Spiel gg. Lahn', '', '')).toMatchObject({ kind: 'spiel', opponent: 'Lahn', home: undefined });
    // Die Angabe im Titel geht vor
    expect(parseEintrag('Spiel gg. Lahn (H)', '', 'Lahn').home).toBe(true);
    expect(parseEintrag('Spiel bei Lahn', '', 'Berssen').home).toBe(false);
  });
  it('„gg.“ mitten im Titel macht aus einer Fahrt kein Spiel', () => {
    expect(parseEintrag('Sommerfahrt zum Saisonabschluss gg. SV Meppen', '', '')).toMatchObject({ kind: 'termin', title: 'Sommerfahrt zum Saisonabschluss gg. SV Meppen' });
  });
  it('Ergebnis aus der Notiz, eigene Tore zuerst', () => {
    expect(parseEintrag('SV Lahn (A)', 'Ergebnis: 1:4\nTorschützen: Müller')).toMatchObject({ kind: 'spiel', home: false, result: [1, 4] });
    expect(parseEintrag('BW Lorup', 'ergebnis 2 - 2')).toMatchObject({ kind: 'spiel', opponent: 'BW Lorup', result: [2, 2] });
    expect(parseEintrag('SV Lahn (H)', 'Halbzeitergebnis: 0:1\nEndergebnis: 10:1 (0:1)').result).toEqual([10, 1]);
    for (const n of ['', 'Ergebnis:', 'Ergebnis: folgt', 'Treffen 18:30 Uhr']) expect(parseEintrag('SV Lahn (H)', n).result).toBeUndefined();
  });
  it('Turniere und andere Termine sind keine Spiele', () => {
    expect(parseEintrag('Raddecup in Berßen', '')).toMatchObject({ kind: 'termin', title: 'Raddecup in Berßen', training: false });
    expect(parseEintrag('Hallenturnier (A)', 'Ergebnis: 2:1')).toMatchObject({ kind: 'termin', title: 'Hallenturnier' });
    expect(parseEintrag('Grillabend bei Hans', '')).toMatchObject({ kind: 'termin', title: 'Grillabend bei Hans' });
    expect(parseEintrag('Spielersitzung', '')).toMatchObject({ kind: 'termin' });
  });
  it('Training erkennen', () => {
    for (const t of ['Training', 'AH-Training', 'Abschlusstraining', 'TRAINING C-Platz']) expect(parseEintrag(t, '').training).toBe(true);
    for (const t of ['Trainingslager', 'Trainingsspiel gegen SV Lahn (H)', 'Weihnachtsfeier']) expect(parseEintrag(t, '').training).toBe(false);
  });
});

describe('Kalenderdatei lesen', () => {
  it('übernimmt Titel, Zeit, Ende und Ort – aber keine Notizen oder Teilnehmer', () => {
    const { events, trainings } = read(['UID:geheim-1@cloud.example.org', at('20260325T193000'), 'DTEND;TZID=Europe/Berlin:20260325T211500', 'SUMMARY:SV Lahn (H)', 'LOCATION:Sportplatz Berßen', 'DESCRIPTION:Ergebnis: 3:1\\nTorschützen: Müller 2\\, Schulte', 'ATTENDEE;CN=Max Muster:mailto:max@example.org']);
    expect(trainings).toEqual([]);
    expect(events).toEqual([{ id: expect.stringMatching(/^ah-[0-9a-f]{16}$/), date: '2026-03-25', time: '19:30', end: '2026-03-25T21:15', title: 'Spiel', bereich: 'Alte Herren', kind: 'spiel', opponent: 'SV Lahn', home: true, result: [3, 1], place: 'Sportplatz Berßen', source: 'kalender' }]);
    expect(JSON.stringify(events)).not.toMatch(/Müller|Schulte|Muster|example|geheim/);
  });
  it('alte Jahre bleiben erhalten', () => {
    expect(read(['UID:a', at('20190501T190000'), 'SUMMARY:SV Lahn (H)']).events.map((e) => e.date)).toEqual(['2019-05-01']);
  });
  it('rechnet UTC und fremde Zeitzonen in deutsche Zeit um, Zeit ohne Zone gilt als deutsch', () => {
    const t = (start: string) => { const e = read(['UID:a', start, 'SUMMARY:Feier']).events[0]; return `${e.date} ${e.time}`; };
    expect(t('DTSTART:20260624T173000Z')).toBe('2026-06-24 19:30');
    expect(t('DTSTART:20261231T233000Z')).toBe('2027-01-01 00:30');
    expect(t('DTSTART:20260624T193000')).toBe('2026-06-24 19:30');
    expect(t('DTSTART;TZID=Unbekannt/Zone:20260624T193000')).toBe('2026-06-24 19:30');
  });
  it('ganztägig und mehrtägig', () => {
    const [e] = read(['UID:a', 'DTSTART;VALUE=DATE:20260612', 'DTEND;VALUE=DATE:20260615', 'SUMMARY:Mannschaftsfahrt']).events;
    expect(e).toMatchObject({ date: '2026-06-12', end: '2026-06-15' });
    expect(e.time).toBeUndefined();
  });
  it('Serie: Uhrzeit bleibt über die Zeitumstellung gleich, höchstens 12 Monate voraus', () => {
    const { events, trainings } = read(['UID:t', at('20270317T190000'), 'RRULE:FREQ=WEEKLY;BYDAY=WE', 'SUMMARY:Training']);
    expect(events).toEqual([]);
    expect(new Set(trainings.map((e) => e.time))).toEqual(new Set(['19:00']));
    expect(trainings[0].date).toBe('2027-03-17');
    expect(trainings.at(-1)!.date).toBe('2027-12-22');
    expect(new Set(trainings.map((e) => e.id)).size).toBe(trainings.length);
  });
  it('Serie: gelöschte, abgesagte und verlegte Einzeltermine', () => {
    const { trainings } = read(
      ['UID:t', at('20270303T190000'), 'RRULE:FREQ=WEEKLY;COUNT=4', 'EXDATE;TZID=Europe/Berlin:20270310T190000', 'SUMMARY:Training'],
      ['UID:t', 'RECURRENCE-ID;TZID=Europe/Berlin:20270317T190000', at('20270318T200000'), 'SUMMARY:Training'],
      ['UID:t', 'RECURRENCE-ID;TZID=Europe/Berlin:20270324T190000', at('20270324T190000'), 'STATUS:CANCELLED', 'SUMMARY:Training'],
    );
    expect(trainings.map((e) => `${e.date} ${e.time}`)).toEqual(['2027-03-03 19:00', '2027-03-18 20:00']);
  });
  it('Serie: aus einem Trainingstermin wird ein Spiel', () => {
    const { events, trainings } = read(
      ['UID:t', at('20270303T190000'), 'RRULE:FREQ=WEEKLY;COUNT=2', 'SUMMARY:Training'],
      ['UID:t', 'RECURRENCE-ID;TZID=Europe/Berlin:20270310T190000', at('20270310T193000'), 'SUMMARY:SV Lahn (H)'],
    );
    expect(trainings.map((e) => e.date)).toEqual(['2027-03-03']);
    expect(events.map((e) => e.opponent)).toEqual(['SV Lahn']);
  });
  it('lässt private, vertrauliche, abgesagte und titellose Einträge weg', () => {
    const e = (x: string[]) => ['UID:' + x.join(), at('20270303T190000'), ...x];
    expect(read(e(['SUMMARY:A', 'CLASS:PRIVATE']), e(['SUMMARY:Beschäftigt', 'CLASS:CONFIDENTIAL']), e(['SUMMARY:C', 'STATUS:CANCELLED']), e([]), e(['SUMMARY:  '])).events).toEqual([]);
  });
  it('ein kaputter Eintrag kostet nicht den ganzen Kalender', () => {
    // Warnung abfangen, sonst erscheint sie bei jedem Lauf in GitHub Actions, als käme sie aus dem echten Kalender
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { events } = read(['UID:x', 'DTSTART:kaputt', 'SUMMARY:Kaputt'], ['UID:z', 'SUMMARY:Ohne Datum'], ['UID:y', at('20270303T190000'), 'SUMMARY:Feier']);
    expect(events.map((e) => e.title)).toEqual(['Feier']);
    expect(warn.mock.calls.flat().join()).toContain('2 Einträge waren nicht lesbar');
    warn.mockRestore();
  });
});

describe('Kennungen', () => {
  it('Einträge ohne UID stören sich nicht gegenseitig', () => {
    expect(read([at('20270303T190000'), 'SUMMARY:A'], [at('20270304T190000'), 'SUMMARY:B']).events.map((e) => e.title)).toEqual(['A', 'B']);
  });
  it('bleiben über mehrere Läufe gleich', () => {
    const e = ['UID:a', at('20270303T190000'), 'SUMMARY:A'];
    expect(read(e).events[0].id).toBe(read(e).events[0].id);
  });
});

describe('Kalender laden', () => {
  const URL_ = 'https://cloud.example.org/remote.php/dav/public-calendars/GEHEIM?export';
  const good = ics(['UID:a', at('20260325T193000'), 'SUMMARY:SV Lahn (H)'], ['UID:b', at('20270303T190000'), 'SUMMARY:Training'], ['UID:c', at('20260704T190000'), 'SUMMARY:Grillabend'], ['UID:d', at('20260705T190000'), 'SUMMARY:Geheim', 'CLASS:PRIVATE']);
  const run = async (answers: (() => Response | Promise<Response>)[], url: string | undefined = URL_) => {
    const log: string[] = [];
    const spies = (['log', 'info', 'warn', 'error'] as const).map((k) => vi.spyOn(console, k).mockImplementation((...a) => void log.push(a.join(' '))));
    const f = vi.fn(async () => answers.shift()!());
    const res = await loadKalender(url, 'Alte Herren', { fetch: f as unknown as typeof fetch, pause: 0, now: NOW });
    spies.forEach((s) => s.mockRestore());
    return { res, calls: f.mock.calls.length, log: log.join('\n') };
  };
  it('meldet nur Anzahlen', async () => {
    const { res, log } = await run([() => new Response(good)]);
    expect(res.events).toHaveLength(2);
    expect(res.trainings).toHaveLength(1);
    expect(log).toContain('2026: 2 (davon 1 Spiele)');
    expect(log).toContain('ausgelassen (privat, vertraulich, abgesagt, ohne Titel): 1');
    expect(log).toContain('Training: 1');
    expect(log).not.toMatch(/GEHEIM|example\.org|Lahn|Grillabend|Geheim/);
  });
  it('versucht es dreimal und verrät die Adresse nicht', async () => {
    const netz = () => Promise.reject(Object.assign(new TypeError('fetch failed https://cloud.example.org'), { cause: { code: 'ENOTFOUND', hostname: 'cloud.example.org' } }));
    const { res, calls, log } = await run([() => new Response('', { status: 503 }), netz, netz]);
    expect(calls).toBe(3);
    expect(res).toEqual({ events: [], trainings: [] });
    expect(log).toContain('ENOTFOUND');
    expect(log).not.toMatch(/GEHEIM|example\.org/);
  });
  it('zweiter Versuch klappt', async () => {
    expect((await run([() => new Response('', { status: 502 }), () => new Response(good)])).res.events).toHaveLength(2);
  });
  it('Anmeldeseite statt Kalender gilt als Fehler', async () => {
    const html = () => new Response('<!doctype html><title>Anmelden</title>');
    const { res, log } = await run([html, html, html]);
    expect(res.events).toEqual([]);
    expect(log).toContain('keine Kalenderdatei');
  });
  it('ohne Secret still, bei ungültiger Adresse mit Hinweis ohne Adresse', async () => {
    expect(await run([], '')).toMatchObject({ calls: 0, log: '' });
    const bad = await run([], 'http://cloud.example.org/GEHEIM');
    expect(bad.calls).toBe(0);
    expect(bad.log).toContain('AH_KALENDER_URL');
    expect(bad.log).not.toMatch(/GEHEIM|example\.org/);
  });
});
