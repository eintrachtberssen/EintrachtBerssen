// Erzeugt vor dem Build kleine Vorschaubilder (WebP) für Kacheln und Galerien.
// Ausgabe: public/images/thumbs/<Breite>/<Pfad>.webp und .cache/thumbs.json (Maße der Originale).
// Beides ist nicht im Repository. Fehlt es, zeigt die Seite einfach die Originale (src/lib/thumbs.ts).
import sharp from 'sharp';
import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { eachParallel, walk } from './lib/files.mjs';

export const WIDTHS = [480, 960];
const collator = new Intl.Collator('de', { numeric: true, sensitivity: 'base' });

/** Fotoalben zeigen kleine Kacheln: Nur das erste Bild (Titelbild in der Übersicht) braucht auch die große Vorschau. */
function albumCovers(rels) {
  const first = new Map();
  for (const rel of rels.filter((r) => r.startsWith('galerien/')).sort(collator.compare)) {
    if (!first.has(dirname(rel))) first.set(dirname(rel), rel);
  }
  return new Set(first.values());
}

/**
 * @param {string} root Ordner mit den Originalen (public/images)
 * @param {string} manifestFile Ziel der Maße-Datei
 * @returns {Promise<{images:number, created:number}>}
 */
export async function makeThumbs(root = 'public/images', manifestFile = '.cache/thumbs.json') {
  const out = join(root, 'thumbs');
  const manifest = {};
  let created = 0;
  const files = existsSync(root)
    ? walk(root).filter((f) => /\.(jpe?g|png|webp)$/i.test(f) && !f.startsWith(out + sep))
    : [];
  const relOf = (file) => relative(root, file).split(sep).join('/');
  const covers = albumCovers(files.map(relOf));
  await eachParallel(files, async (file) => {
    const rel = relOf(file);
    try {
      const { width, height } = (await sharp(file).metadata()).autoOrient;
      // Kleine Originale bleiben, wie sie sind. Die große Vorschau ist höchstens so breit wie das Original.
      const widths = width <= WIDTHS[0] ? [] : rel.startsWith('galerien/') && !covers.has(rel) ? [WIDTHS[0]] : WIDTHS;
      for (const w of widths) {
        const target = join(out, String(w), `${rel}.webp`);
        if (existsSync(target) && statSync(target).mtimeMs >= statSync(file).mtimeMs) continue;
        mkdirSync(dirname(target), { recursive: true });
        await sharp(file, { failOn: 'none' }).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 72 }).toFile(target);
        created++;
      }
      manifest[rel] = { width, height, thumbs: widths };
    } catch (e) {
      // Ein kaputtes Bild darf den Bau nicht stoppen – es wird dann wie bisher im Original eingebunden
      console.warn(`Kein Vorschaubild für ${rel}: ${e.message}`);
    }
  });
  mkdirSync(dirname(manifestFile), { recursive: true });
  const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => (a < b ? -1 : 1)));
  writeFileSync(manifestFile, JSON.stringify(sorted));
  return { images: files.length, created };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { images, created } = await makeThumbs();
  console.log(`Vorschaubilder: ${created} neu erzeugt (${images} Bilder geprüft)`);
}
