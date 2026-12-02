import { describe, expect, it } from 'vitest';
import { unified } from 'unified';
import rehypeParse from 'rehype-parse';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize from 'rehype-sanitize';
import rehypeStringify from 'rehype-stringify';
import { safeHref, safeEmbedSrc, safeFussballdeScript } from '../src/lib/safe-url.mjs';
import { sanitizeHtml, sanitizeSchema } from '../src/lib/sanitize.mjs';
import { consentHtml, rehypeConsentEmbed } from '../src/lib/rehype.mjs';
import { downloadsSchema } from '../src/lib/schemas';

describe('safeHref', () => {
  it('allows page paths, anchors, http(s), mailto and tel', () => {
    for (const v of ['/verein/', '#halle', 'https://e.de/x', 'http://e.de', 'mailto:a@b.de', 'tel:+4959651234']) expect(safeHref(v)).toBe(v);
  });
  it('rejects javascript:, data:, protocol-relative and empty values', () => {
    for (const v of ['javascript:alert(1)', ' JavaScript:alert(1)', 'data:text/html,<script>', '//evil.example/', '', null, undefined]) expect(safeHref(v)).toBeUndefined();
  });
});

describe('safeEmbedSrc', () => {
  it('accepts known providers over https only', () => {
    expect(safeEmbedSrc('youtube', 'https://www.youtube.com/embed/abc')).toBe('https://www.youtube-nocookie.com/embed/abc');
    expect(safeEmbedSrc('youtube', 'https://youtube.com/embed/abc?start=5')).toBe('https://www.youtube-nocookie.com/embed/abc?start=5');
    expect(safeEmbedSrc('fussballde', '138b2849-4bc8-4b61-8460-7d80eff6bbf1')).toBe('138b2849-4bc8-4b61-8460-7d80eff6bbf1');
  });
  it('rejects other hosts, http, javascript: and unknown providers', () => {
    expect(safeEmbedSrc('youtube', 'http://www.youtube.com/embed/abc')).toBeUndefined();
    expect(safeEmbedSrc('youtube', 'https://www.youtube.com.evil.example/embed/abc')).toBeUndefined();
    expect(safeEmbedSrc('youtube', 'javascript:alert(1)')).toBeUndefined();
    // Google Maps steht nicht in der Datenschutzerklärung → wird nicht eingebettet
    expect(safeEmbedSrc('maps', 'https://www.google.com/maps/embed?pb=1')).toBeUndefined();
    expect(safeEmbedSrc('other', 'https://example.org/')).toBeUndefined();
    expect(safeEmbedSrc('fussballde', '"><script>')).toBeUndefined();
  });
  it('only accepts fussball.de scripts over https', () => {
    expect(safeFussballdeScript('https://www.fussball.de/widgets.js')).toBe('https://www.fussball.de/widgets.js');
    expect(safeFussballdeScript('https://fussball.de.evil.example/widgets.js')).toBeUndefined();
    expect(safeFussballdeScript('http://www.fussball.de/widgets.js')).toBeUndefined();
  });
});

describe('consentHtml', () => {
  it('renders no placeholder for unsafe sources', () => {
    const h = consentHtml('other', 'javascript:alert(1)', 'X');
    expect(h).not.toContain('data-consent-src');
    expect(h).not.toContain('javascript:');
  });
  it('drops a foreign widget script', () => {
    const h = consentHtml('fussballde', '138b2849-4bc8-4b61-8460-7d80eff6bbf1', 'S', { type: 'table', script: 'https://evil.example/x.js' });
    expect(h).not.toContain('evil.example');
  });
});

describe('sanitizeHtml', () => {
  it('removes scripts, event handlers, iframes, styles and javascript: links', () => {
    const out = sanitizeHtml('<p onclick="x()" style="color:red">Hi<script>alert(1)</script></p><iframe src="https://e.de"></iframe><a href="javascript:alert(1)">x</a><img src="x" onerror="alert(1)">');
    expect(out).not.toMatch(/script|onclick|onerror|iframe|style=|javascript:/i);
    expect(out).toContain('<p>Hi</p>');
  });
  it('keeps normal formatting, tables, images and links', () => {
    const html = '<h3>Montag</h3><p>Dienstag 19 Uhr<br>Freitag</p><table><tr><td colspan="2">A</td></tr></table><img src="/images/a.jpg" alt="A"><a href="https://e.de/">e</a>';
    const out = sanitizeHtml(html);
    for (const s of ['<h3>Montag</h3>', '<br>', 'colspan="2"', 'src="/images/a.jpg"', 'alt="A"', 'href="https://e.de/"']) expect(out).toContain(s);
  });
});

describe('Markdown pipeline (raw → sanitize → consent)', () => {
  const run = (html: string) =>
    String(unified().use(rehypeParse, { fragment: true }).use(rehypeRaw).use(rehypeSanitize, sanitizeSchema).use(rehypeConsentEmbed).use(rehypeStringify, { allowDangerousHtml: true }).processSync(html));
  it('keeps consent-embed placeholders working after sanitizing', () => {
    const out = run('<div class="consent-embed" data-kind="youtube" data-src="https://www.youtube.com/embed/abc"><a href="x">x</a></div><script>alert(1)</script>');
    expect(out).toContain('data-consent-src="https://www.youtube-nocookie.com/embed/abc"');
    expect(out).toContain('Inhalt laden');
    expect(out).not.toContain('<script');
  });
});

describe('downloadsSchema', () => {
  it('drops entries with unsafe links and keeps paths and https links', () => {
    const r = downloadsSchema.parse({ downloads: [
      { title: 'Antrag', file: '/downloads/antrag.pdf' },
      { title: 'Extern', url: 'https://e.de/a.pdf' },
      { title: 'Böse', url: 'javascript:alert(1)' },
      { title: 'Mail', url: 'mailto:a@b.de' },
    ] });
    expect(r.map((d) => d.title)).toEqual(['Antrag', 'Extern']);
  });
});

import { CSP } from '../src/lib/csp';

describe('Content-Security-Policy', () => {
  const dir = (name: string) => CSP.split('; ').find((d) => d.startsWith(name + ' '))!;
  it('forbids inline scripts and plugins', () => {
    expect(dir('script-src')).not.toMatch(/unsafe-inline|unsafe-eval|\*(?!\.fussball\.de)/);
    expect(dir('object-src')).toBe("object-src 'none'");
  });
  it('allows exactly the embed providers we use', () => {
    expect(dir('frame-src')).toContain('https://www.youtube-nocookie.com');
    expect(dir('frame-src')).toContain('fussball.de');
    expect(dir('frame-src')).not.toContain('google');
  });
});
