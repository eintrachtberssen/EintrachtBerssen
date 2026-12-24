// Bereitet hochgeladene Fotos vor dem Build auf: max. 1600 px Breite und keine Metadaten
// (Handyfotos enthalten oft den Aufnahmeort). Läuft im GitHub-Workflow; Dateinamen und Pfade
// bleiben gleich, damit Verweise gültig bleiben.
import sharp from 'sharp';
import { existsSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { eachParallel, walk } from './lib/files.mjs';

const MAX = 1600;

/** @returns {Promise<number>} Anzahl geänderter Bilder (verkleinert oder von Metadaten befreit) */
export async function optimizeImages(dir, max = MAX) {
  if (!existsSync(dir)) return 0;
  let n = 0;
  await eachParallel(walk(dir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)), async (file) => {
    const meta = await sharp(file).metadata();
    const tooWide = Boolean(meta.width && meta.width > max);
    if (!tooWide && !meta.exif && !meta.xmp && !meta.iptc) return;
    // rotate() übernimmt die Drehung aus den Metadaten ins Bild; sharp schreibt danach keine Metadaten mehr
    const img = sharp(file, { failOn: 'none' }).rotate().resize({ width: max, withoutEnlargement: true });
    // Nur bereinigte Fotos behalten eine höhere Qualität, weil sie nicht kleiner werden
    const quality = tooWide ? 80 : 90;
    const fmt = meta.format === 'png' ? img.png({ compressionLevel: 9 }) : meta.format === 'webp' ? img.webp({ quality }) : img.jpeg({ quality, mozjpeg: true });
    writeFileSync(file, await fmt.toBuffer());
    n++;
  });
  return n;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dirs = process.argv.length > 2 ? process.argv.slice(2) : ['public/images/uploads', 'public/images/galerien'];
  let n = 0;
  for (const d of dirs) n += await optimizeImages(d);
  console.log(`${n} Bild(er) verkleinert oder von Metadaten befreit`);
}
