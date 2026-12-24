import { existsSync, readFileSync } from 'node:fs';
import { url } from './url';

/** Von scripts/thumbs.mjs geschrieben: Maße der Originale und vorhandene Vorschau-Breiten. */
export type Manifest = Record<string, { width: number; height: number; thumbs: number[] }>;

const FILE = '.cache/thumbs.json';
let cached: Manifest | undefined;
function manifest(): Manifest {
  // Ohne Vorschaubilder (z. B. in den Tests) werden überall die Originale eingebunden
  cached ??= existsSync(FILE) ? (JSON.parse(readFileSync(FILE, 'utf8')) as Manifest) : {};
  return cached;
}

const decode = (p: string) => { try { return decodeURIComponent(p); } catch { return p; } };
/** „/images/uploads/Foto%201.jpg“ → „uploads/Foto 1.jpg“ (Schlüssel der Maße-Datei) */
const key = (src: string) => decode(src).replace(/^\/images\//, '');

/**
 * Attribute für ein kleines <img>: Vorschaubilder statt des vollen Fotos.
 * `sizes` beschreibt wie im HTML-Attribut, wie breit das Bild angezeigt wird.
 * `original` bietet für große Flächen zusätzlich das volle Foto an.
 */
export function thumb(src: string, sizes: string, { original = false } = {}, m: Manifest = manifest()): { src: string; srcset?: string; sizes?: string } {
  const k = key(src);
  const e = m[k];
  if (!e?.thumbs.length) return { src: url(src) };
  const path = k.split('/').map(encodeURIComponent).join('/');
  const at = (w: number) => url(`/images/thumbs/${w}/${path}.webp`);
  const largest = Math.max(...e.thumbs);
  const set = e.thumbs.map((w) => `${at(w)} ${Math.min(w, e.width)}w`);
  if (original && e.width > largest) set.push(`${url(`/images/${path}`)} ${e.width}w`);
  return set.length > 1 ? { src: at(largest), srcset: set.join(', '), sizes } : { src: at(largest) };
}

/** Maße des Originals für width/height – der Browser hält dann den Platz frei, und nichts springt beim Laden. */
export function imageSize(src: string, m: Manifest = manifest()): { width?: number; height?: number } {
  const e = m[key(src)];
  return e ? { width: e.width, height: e.height } : {};
}

/** Hochformat oder quadratisch (Plakate, Handyfotos): im breiten Kachelrahmen würde zu viel abgeschnitten. */
export function isTall(src: string, m: Manifest = manifest()): boolean {
  const e = m[key(src)];
  return Boolean(e && e.height >= e.width);
}
