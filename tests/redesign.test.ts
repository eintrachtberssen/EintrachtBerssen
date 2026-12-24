import { describe, expect, it } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { readFileSync } from 'node:fs';
import NextEvents from '../src/components/NextEvents.astro';
import PageHero from '../src/components/PageHero.astro';
import Gallery from '../src/components/Gallery.astro';
import { mitgliedSchema, partnerSchema } from '../src/lib/schemas';
import { articleJsonLd, eventsJsonLd, jsonLdHtml } from '../src/lib/jsonld';
import { trainingChips } from '../src/lib/training';
import type { Event } from '../src/lib/termine';

const render = async (C: any, props: Record<string, unknown>) => (await AstroContainer.create()).renderToString(C, { props });
const data = (f: string) => JSON.parse(readFileSync(new URL(`../src/data/${f}`, import.meta.url), 'utf8'));

describe('trainingChips', () => {
  it('splits short training times into chips', () => {
    expect(trainingChips('Dienstag 19 Uhr<br>\nFreitag 18:30 Uhr')).toEqual(['Dienstag 19 Uhr', 'Freitag 18:30 Uhr']);
    expect(trainingChips('- **mittwochs** 19:00 Uhr')).toEqual(['mittwochs 19:00 Uhr']);
  });
  it('shows nothing for long texts, headings or empty fields', () => {
    expect(trainingChips('<h3>Montag</h3>\nab 18 Uhr Frauentennis')).toEqual([]);
    expect(trainingChips('a\nb\nc\nd')).toEqual([]);
    expect(trainingChips('x'.repeat(61))).toEqual([]);
    expect(trainingChips(undefined)).toEqual([]);
  });
});

describe('NextEvents', () => {
  const ev = (n: number, extra: Partial<Event> = {}): Event => ({ id: `e${n}`, date: `2027-01-1${n}`, title: `Termin ${n}`, bereich: 'Verein', kind: 'termin', source: 'cms', ...extra });
  it('shows at most three events; games with opponent and home/away', async () => {
    const html = await render(NextEvents, { events: [ev(5, { kind: 'spiel', opponent: 'SV Flechum', home: false, bereich: '1. Herren', time: '15:00' }), ev(6), ev(7), ev(8)] });
    expect(html).toContain('15.1.');
    expect(html).toContain('Fr, 15:00');
    expect(html).toContain('1. Herren · Auswärts');
    expect(html).toContain('bei SV Flechum');
    expect(html).toContain('Termin 7');
    expect(html).not.toContain('Termin 8');
  });
});

describe('PageHero', () => {
  it('puts the photo beside the text only when asked to', async () => {
    const split = await render(PageHero, { title: '1. Herren', image: '/images/x.jpg', split: true });
    expect(split).toMatch(/<img[^>]+src="\/images\/x\.jpg"/);
    expect(split).not.toContain('--hero-img');
    expect(await render(PageHero, { title: 'Sportgelände', image: '/images/x.jpg' })).toContain('--hero-img');
    expect(await render(PageHero, { title: 'D-Jugend', split: true })).not.toContain('<img');
  });
});

describe('Gallery', () => {
  it('links to the full photo', async () => {
    const html = await render(Gallery, { images: ['/images/galerien/a/1.jpg'], title: 'Fest' });
    expect(html).toMatch(/<a href="\/images\/galerien\/a\/1\.jpg"/);
    expect(html).toContain('gallery--few');
  });
});

describe('mitgliedSchema', () => {
  it('contains the fees of the current application form', () => {
    const { beitraege, schritte } = mitgliedSchema.parse(data('mitglied.json'));
    expect(beitraege.map((b) => b.betrag)).toEqual(['20 €', '25 €', '50 €', '70 €', '15 €']);
    expect(schritte).toHaveLength(3);
  });
  it('tolerates empty and incomplete entries from the CMS', () => {
    expect(mitgliedSchema.parse({ intro: null, beitraege: [{ betrag: 30, gruppe: 'Paare' }, { betrag: '', gruppe: 'X' }, { gruppe: 'Y' }], schritte: null })).toEqual({
      intro: undefined, beitraege: [{ betrag: '30', gruppe: 'Paare', zusatz: undefined, hervorheben: false }], schritte: [],
    });
  });
});

describe('partnerSchema', () => {
  it('is valid as stored and accepts an empty file', () => {
    expect(() => partnerSchema.parse(data('partner.json'))).not.toThrow();
    expect(partnerSchema.parse({})).toEqual({ facebook: undefined, partner: [] });
  });
  it('drops unsafe links and entries without a name', () => {
    const p = partnerSchema.parse({ facebook: 'javascript:alert(1)', partner: [{ name: 'A', link: 'https://a.de' }, { name: 'B', link: 'javascript:x' }, { name: ' ', logo: '/x.png' }] });
    expect(p.facebook).toBeUndefined();
    expect(p.partner).toEqual([{ name: 'A', logo: undefined, link: 'https://a.de' }, { name: 'B', logo: undefined, link: undefined }]);
  });
});

describe('strukturierte Daten', () => {
  it('lists upcoming events that have a place', () => {
    const e: Event = { id: 'a', date: '2027-02-20', time: '09:00', title: 'Testspiel', bereich: '1. Herren', kind: 'spiel', opponent: 'SV Flechum', home: false, place: 'Haselünne', source: 'cms' };
    const g = eventsJsonLd((p) => `https://e.de${p}`, [e, { ...e, id: 'b', place: undefined }])['@graph'] as Record<string, unknown>[];
    expect(g).toHaveLength(1);
    expect(g[0]).toMatchObject({ '@type': 'SportsEvent', name: '1. Herren: bei SV Flechum', startDate: '2027-02-20T09:00', location: { name: 'Haselünne' } });
  });
  it('cannot break out of the script element', () => {
    const html = jsonLdHtml(articleJsonLd((p) => `https://e.de${p}`, { id: 'x', title: '</script><script>alert(1)</script>', date: new Date('2026-12-01') }));
    expect(html).not.toContain('</script>');
    expect(JSON.parse(html)).toMatchObject({ '@type': 'NewsArticle', datePublished: '2026-12-01', mainEntityOfPage: 'https://e.de/beitrag/x/' });
  });
});
