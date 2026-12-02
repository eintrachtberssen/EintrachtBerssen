/**
 * Content-Security-Policy (als <meta>, da GitHub Pages keine eigenen HTTP-Header erlaubt).
 * Skripte nur von der eigenen Seite und von fussball.de (Spielplan-Widget, erst nach Klick),
 * iframes nur von YouTube (ohne Cookies) und fussball.de. Inline-Skripte sind komplett verboten –
 * selbst eingeschleustes <script> oder onclick=… würde der Browser nicht ausführen.
 * Inline-Styles bleiben erlaubt (style="…" für Hintergrundbilder und die Druckseiten).
 * Neue externe Anbieter hier UND in der Datenschutzerklärung ergänzen.
 */
const FUSSBALLDE = 'https://www.fussball.de https://*.fussball.de';

export const CSP = [
  "default-src 'self'",
  `script-src 'self' ${FUSSBALLDE}`,
  `style-src 'self' 'unsafe-inline' ${FUSSBALLDE}`,
  `img-src 'self' data: ${FUSSBALLDE}`,
  "font-src 'self' data:",
  `connect-src 'self' ${FUSSBALLDE}`,
  `frame-src https://www.youtube-nocookie.com ${FUSSBALLDE}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  'upgrade-insecure-requests',
].join('; ');
