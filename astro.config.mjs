import { defineConfig } from 'astro/config';
import { readFileSync } from 'node:fs';
import { unified } from '@astrojs/markdown-remark';
import sitemap from '@astrojs/sitemap';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize from 'rehype-sanitize';
import { rehypeBase, rehypeConsentEmbed } from './src/lib/rehype.mjs';
import { sanitizeSchema } from './src/lib/sanitize.mjs';
import { legacyRedirects } from './src/lib/redirects.mjs';

// Alte Joomla-Adressen → neue Seiten (GitHub Pages kann keine echten 301)
const redirects = JSON.parse(readFileSync('./src/data/redirects.json', 'utf8'));

const site = process.env.SITE_URL || 'https://eintrachtberssen.github.io';
const base = process.env.BASE_PATH ?? '/EintrachtBerssen';

export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  integrations: [
    legacyRedirects(redirects, base, site),
    // sitemap-index.xml für Suchmaschinen; Druckseiten und Weiterleitungen gehören nicht hinein
    sitemap({ filter: (page) => !/\/(druck|spielplan)\//.test(page) && !page.endsWith('/404/') }),
  ],
  build: { format: 'directory' },
  markdown: {
    // remark/rehype-Verarbeitung (seit Astro 7 nicht mehr Standard), damit unsere Filter laufen.
    // Reihenfolge wichtig: rohes HTML einlesen → bereinigen → Zwei-Klick-Platzhalter → Base-Pfad
    processor: unified({
      rehypePlugins: [rehypeRaw, [rehypeSanitize, sanitizeSchema], rehypeConsentEmbed, [rehypeBase, { base }]],
    }),
  },
});
