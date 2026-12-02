import type { APIRoute } from 'astro';

// robots.txt: alles erlaubt außer den Druckseiten, mit Verweis auf die Sitemap.
// Hinweis: Suchmaschinen lesen robots.txt nur im Wurzelverzeichnis der Domain – wirksam also erst
// nach dem Umzug auf die eigene Domain (BASE_PATH = /), vorher schadet die Datei aber nicht.
export const GET: APIRoute = ({ site }) => {
  const base = import.meta.env.BASE_URL.replace(/\/+$/, '');
  const sitemap = new URL(`${base}/sitemap-index.xml`, site).href;
  return new Response(`User-agent: *\nDisallow: ${base}/druck/\n\nSitemap: ${sitemap}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
