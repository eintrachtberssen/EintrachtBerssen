// Rehype-Plugins für Markdown-Inhalte.
import { visit } from 'unist-util-visit';
import { safeEmbedSrc, safeFussballdeScript } from './safe-url.mjs';

export const PROVIDERS = {
  youtube: 'YouTube (Google)',
  fussballde: 'fussball.de',
  other: 'einem externen Anbieter',
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** HTML für den Zwei-Klick-Platzhalter. Wird von ConsentEmbed.astro und rehypeConsentEmbed genutzt. */
export function consentHtml(kind, src, title = 'Externer Inhalt', { type, script } = {}) {
  const provider = PROVIDERS[kind] ?? PROVIDERS.other;
  const k = PROVIDERS[kind] ? kind : 'other';
  // Nur bekannte Anbieter mit geprüfter Adresse – alles andere wird gar nicht erst eingebettet.
  const safeSrc = safeEmbedSrc(k, src);
  if (!safeSrc) return `<p class="muted">Externer Inhalt (${esc(provider)}) kann hier nicht angezeigt werden.</p>`;
  const safeScript = script ? safeFussballdeScript(script) : undefined;
  const safeType = type && /^[a-z_-]+$/i.test(type) ? type : undefined;
  const extra = (safeType ? ` data-consent-type="${esc(safeType)}"` : '') + (safeScript ? ` data-consent-script="${esc(safeScript)}"` : '');
  return `<div class="consent consent--${k}" data-consent-kind="${k}" data-consent-src="${esc(safeSrc)}" data-consent-title="${esc(title)}"${extra}>`
    + `<div class="consent__inner"><p class="consent__title">${esc(title)}</p>`
    + `<p class="consent__text">Dieser Inhalt wird von ${esc(provider)} bereitgestellt. Beim Laden werden Daten (z.&nbsp;B. deine IP-Adresse) an ${esc(provider)} übertragen.</p>`
    + `<button type="button" class="btn" data-consent-load>Inhalt laden</button>`
    // fussball.de: Zustimmung auf Wunsch merken (nur im Browser, siehe Datenschutz)
    + (k === 'fussballde' ? `<label class="consent__remember"><input type="checkbox" data-consent-remember> fussball.de-Inhalte künftig immer laden</label>` : '')
    + `</div></div>`;
}

/** Ersetzt <div class="consent-embed" data-kind data-src> durch den Zwei-Klick-Platzhalter. */
const RAW_EMBED = /<div class="consent-embed" data-kind="([a-z]+)" data-src="([^"]*)">[\s\S]*?<\/div>/g;
const titleFor = (kind) => (kind === 'youtube' ? 'Video' : 'Externer Inhalt');
const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&amp;/g, '&');

export function rehypeConsentEmbed() {
  return (tree) => {
    visit(tree, 'raw', (node) => {
      node.value = node.value.replace(RAW_EMBED, (_, kind, src) => consentHtml(kind, unesc(src), titleFor(kind)));
    });
    visit(tree, 'element', (node, index, parent) => {
      const cls = node.properties?.className;
      if (node.tagName !== 'div' || !parent || !(Array.isArray(cls) ? cls.includes('consent-embed') : cls === 'consent-embed')) return;
      const kind = node.properties.dataKind ?? 'other';
      const src = node.properties.dataSrc ?? '';
      parent.children[index] = { type: 'raw', value: consentHtml(kind, src, titleFor(kind)) };
    });
  };
}

/** Setzt den Base-Pfad vor wurzel-relative src/href (z. B. /images/… → /EintrachtBerssen/images/…). */
export function rehypeBase({ base = '/' } = {}) {
  const b = base.replace(/\/+$/, '');
  return (tree) => {
    if (!b) return;
    const esc = b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const rawRe = new RegExp(`(\\s(?:src|href)=["'])\\/(?!\\/)(?!${esc.slice(1)}\\/)`, 'g');
    visit(tree, 'raw', (node) => { node.value = node.value.replace(rawRe, `$1${b}/`); });
    visit(tree, 'element', (node) => {
      for (const attr of ['src', 'href']) {
        const v = node.properties?.[attr];
        if (typeof v === 'string' && v.startsWith('/') && !v.startsWith('//') && !v.startsWith(`${b}/`)) node.properties[attr] = `${b}${v}`;
      }
    });
  };
}
