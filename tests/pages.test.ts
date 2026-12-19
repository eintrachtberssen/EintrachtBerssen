import { describe, expect, it } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import SectionView from '../src/components/SectionView.astro';
import PostCard from '../src/components/PostCard.astro';
import ConsentEmbed from '../src/components/ConsentEmbed.astro';
import { findSection } from '../src/data/sections';
import { rehypeConsentEmbed, rehypeBase, consentHtml } from '../src/lib/rehype.mjs';
import { unified } from 'unified';
import rehypeParse from 'rehype-parse';
import rehypeStringify from 'rehype-stringify';

const render = async (C: any, props: Record<string, unknown>) => (await AstroContainer.create()).renderToString(C, { props });

describe('SectionView', () => {
  it('shows a friendly note and contacts when a section has neither text nor posts', async () => {
    const html = await render(SectionView, {
      section: findSection(['fitness-gymnastik'])!, path: ['fitness-gymnastik'], posts: [],
      contacts: [{ id: 'x', data: { group: 'Fitness/Gymnastik', name: 'Marianne Bröker', role: 'Rückensport Frauen' } }],
    });
    expect(html).toContain('noch keine Beiträge');
    expect(html).toContain('Marianne Bröker');
  });
});

describe('PostCard', () => {
  it('renders a post without image and without tags', async () => {
    const html = await render(PostCard, { post: { id: 'x', data: { title: 'Ohne Bild', date: new Date('2026-01-01'), tags: [], gallery: [] } } });
    expect(html).toContain('Ohne Bild');
    expect(html).toContain('1. Januar 2026');
  });
});

describe('ConsentEmbed', () => {
  it('renders no iframe before consent', async () => {
    const html = await render(ConsentEmbed, { kind: 'youtube', src: 'https://www.youtube.com/embed/abc', title: 'Video' });
    expect(html).not.toContain('<iframe');
    expect(html).toContain('Inhalt laden');
    expect(html).toContain('YouTube');
  });
});

describe('rehype plugins', () => {
  const run = (html: string, base = '/EintrachtBerssen/') =>
    String(unified().use(rehypeParse, { fragment: true }).use(rehypeConsentEmbed).use(rehypeBase, { base }).use(rehypeStringify).processSync(html));
  it('prefixes root-relative image and link paths with the base path', () => {
    const out = run('<p><img src="/images/a.jpg"><a href="/beitrag/x/">x</a><a href="https://e.de/">e</a></p>');
    expect(out).toContain('src="/EintrachtBerssen/images/a.jpg"');
    expect(out).toContain('href="/EintrachtBerssen/beitrag/x/"');
    expect(out).toContain('href="https://e.de/"');
  });
  it('also prefixes paths inside raw HTML blocks', () => {
    const tree = { type: 'root', children: [{ type: 'raw', value: '<div><img src="/images/b.jpg"><a href="https://x.de/">x</a></div>' }] };
    (rehypeBase as any)({ base: '/EintrachtBerssen/' })(tree);
    expect((tree.children[0] as any).value).toContain('src="/EintrachtBerssen/images/b.jpg"');
    expect((tree.children[0] as any).value).toContain('href="https://x.de/"');
  });
  it('does not double-prefix and leaves base "/" untouched', () => {
    expect(run('<img src="/EintrachtBerssen/images/a.jpg">')).toContain('src="/EintrachtBerssen/images/a.jpg"');
    expect(run('<img src="/images/a.jpg">', '/')).toContain('src="/images/a.jpg"');
  });
  it('also converts consent-embed placeholders inside raw HTML blocks', () => {
    const tree = { type: 'root', children: [{ type: 'raw', value: '<div class="consent-embed" data-kind="youtube" data-src="https://www.youtube.com/embed/abc"><a href="https://www.youtube.com/embed/abc">Externen Inhalt öffnen</a></div>' }] };
    (rehypeConsentEmbed as any)()(tree);
    const v = (tree.children[0] as any).value;
    expect(v).toContain('data-consent-load');
    expect(v).toContain('data-consent-src="https://www.youtube-nocookie.com/embed/abc"');
    expect(v).not.toContain('consent-embed');
  });
  it('turns consent-embed placeholders into a two-click box without iframe', () => {
    const out = run('<div class="consent-embed" data-kind="youtube" data-src="https://www.youtube.com/embed/abc"><a href="x">x</a></div>');
    expect(out).not.toContain('<iframe');
    expect(out).toContain('Inhalt laden');
    expect(out).toContain('data-consent-src="https://www.youtube-nocookie.com/embed/abc"');
  });
});

describe('consentHtml for fussball.de widgets', () => {
  it('carries widget type and script URL as data attributes, escaped', () => {
    const h = consentHtml('fussballde', '138b2849-4bc8-4b61-8460-7d80eff6bbf1', 'Spielplan', { type: 'table', script: 'https://www.fussball.de/widgets.js?a=1&b="2"' });
    expect(h).toContain('data-consent-type="table"');
    expect(h).toContain('data-consent-script="https://www.fussball.de/widgets.js?a=1&amp;b=%222%22"');
    expect(h).toContain('fussball.de');
  });
  it('omits the attributes when not given', () => {
    expect(consentHtml('fussballde', '138b2849-4bc8-4b61-8460-7d80eff6bbf1', 'Spielplan')).not.toContain('data-consent-type');
  });
  it('offers to always load fussball.de content (unchecked by default)', () => {
    const h = consentHtml('fussballde', '138b2849-4bc8-4b61-8460-7d80eff6bbf1', 'Spielplan');
    expect(h).toMatch(/<input type="checkbox" data-consent-remember>/);
    expect(h).not.toMatch(/data-consent-remember[^>]*checked/);
    expect(h).toContain('künftig immer laden');
  });
  it('does not offer the option for other providers', () => {
    expect(consentHtml('youtube', 'https://www.youtube.com/embed/abc', 'Video')).not.toContain('data-consent-remember');
  });
});

import ContactCard from '../src/components/ContactCard.astro';

describe('ContactCard', () => {
  it('shows the photo on the left when one is set', async () => {
    const html = await render(ContactCard, { contact: { id: 'x', data: { name: 'Max Muster', role: 'Trainer', image: '/images/uploads/max.jpg' } } });
    expect(html).toMatch(/<img[^>]+src="[^"]*\/images\/uploads\/max\.jpg"/);
    expect(html).toContain('alt="Max Muster"');
  });
  it('shows no photo (initials only) when none is set or the field is empty', async () => {
    for (const image of [undefined, null, '']) {
      const html = await render(ContactCard, { contact: { id: 'x', data: { name: 'Max Muster', role: 'Trainer', image } } });
      expect(html).not.toContain('<img');
      expect(html).toContain('MM');
    }
  });
});
