// Prüft Adressen, die Redakteure in der Eingabemaske eintragen, bevor sie auf der Seite landen.

/**
 * Link-Ziel nur, wenn es harmlos ist: Seitenpfad (/…), Sprungmarke (#…), http(s), mailto oder tel.
 * Alles andere (z. B. javascript:, data:) → undefined.
 */
export function safeHref(value) {
  const v = String(value ?? '').trim();
  if (!v) return undefined;
  if ((v.startsWith('/') && !v.startsWith('//')) || v.startsWith('#')) return v;
  try {
    const u = new URL(v);
    return ['http:', 'https:', 'mailto:', 'tel:'].includes(u.protocol) ? v : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Erlaubte Anbieter für Zwei-Klick-Einbettungen (iframe) – nur https und nur diese Hosts.
 * Neue Anbieter nur zusammen mit einem Abschnitt in der Datenschutzerklärung ergänzen!
 */
export const EMBED_HOSTS = {
  youtube: ['www.youtube.com', 'youtube.com', 'www.youtube-nocookie.com', 'youtube-nocookie.com'],
};

/**
 * Einbettungs-Adresse prüfen. fussball.de bekommt keine URL, sondern eine Widget-ID.
 * Unbekannte Anbieter (kind „other“) werden nicht eingebettet.
 */
export function safeEmbedSrc(kind, src) {
  const s = String(src ?? '').trim();
  if (kind === 'fussballde') return /^[A-Za-z0-9-]{8,64}$/.test(s) ? s : undefined;
  const hosts = EMBED_HOSTS[kind];
  if (!hosts) return undefined;
  try {
    const u = new URL(s);
    if (u.protocol !== 'https:' || !hosts.includes(u.hostname)) return undefined;
    // YouTube immer im erweiterten Datenschutzmodus (und passend zur Content-Security-Policy)
    if (kind === 'youtube') u.hostname = 'www.youtube-nocookie.com';
    return u.href;
  } catch {
    return undefined;
  }
}

/** Script-Adresse für fussball.de-Widgets: nur https und nur fussball.de. */
export function safeFussballdeScript(src) {
  try {
    const u = new URL(String(src ?? ''));
    return u.protocol === 'https:' && /(^|\.)fussball\.de$/.test(u.hostname) ? u.href : undefined;
  } catch {
    return undefined;
  }
}
