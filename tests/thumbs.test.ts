import { describe, expect, it } from 'vitest';
import sharp from 'sharp';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { makeThumbs } from '../scripts/thumbs.mjs';
import { imageSize, isTall, thumb, type Manifest } from '../src/lib/thumbs';

const pic = (w: number, h: number) => sharp({ create: { width: w, height: h, channels: 3, background: '#c00' } }).jpeg();

describe('makeThumbs', () => {
  it('creates both widths for posts, one for album photos and skips tiny and broken files', async () => {
    const root = mkdtempSync(join(tmpdir(), 'thumbs-'));
    for (const d of ['uploads', 'galerien/2026-fest']) mkdirSync(join(root, d), { recursive: true });
    await pic(1600, 900).toFile(join(root, 'uploads/Foto 1.jpg'));
    await pic(700, 900).toFile(join(root, 'uploads/hoch.jpg'));
    await pic(200, 100).toFile(join(root, 'uploads/klein.jpg'));
    writeFileSync(join(root, 'uploads/kaputt.jpg'), 'kein Bild');
    for (const n of [1, 2, 10]) await pic(1600, 1000).toFile(join(root, `galerien/2026-fest/${n}.jpg`));
    const file = join(root, 'thumbs.json');

    expect((await makeThumbs(root, file)).created).toBe(2 + 2 + 2 + 1 + 1);
    const m = JSON.parse(readFileSync(file, 'utf8')) as Manifest;
    expect(m['uploads/Foto 1.jpg']).toEqual({ width: 1600, height: 900, thumbs: [480, 960] });
    expect(m['galerien/2026-fest/1.jpg'].thumbs).toEqual([480, 960]); // Titelbild des Albums
    expect(m['galerien/2026-fest/10.jpg'].thumbs).toEqual([480]);
    expect(m['uploads/klein.jpg'].thumbs).toEqual([]);
    expect(m['uploads/kaputt.jpg']).toBeUndefined();
    // nie größer als das Original
    expect((await sharp(join(root, 'thumbs/960/uploads/hoch.jpg.webp')).metadata()).width).toBe(700);
    expect(existsSync(join(root, 'thumbs/480/uploads/klein.jpg.webp'))).toBe(false);

    // zweiter Lauf: nichts zu tun, Vorschaubilder gelten nicht selbst als Originale
    const again = await makeThumbs(root, file);
    expect(again).toEqual({ images: 7, created: 0 });
  });
  it('uses the orientation of phone photos for the dimensions', async () => {
    const root = mkdtempSync(join(tmpdir(), 'thumbs-'));
    await pic(1200, 800).withMetadata({ orientation: 6 }).toFile(join(root, 'handy.jpg'));
    const file = join(root, 'thumbs.json');
    await makeThumbs(root, file);
    expect(JSON.parse(readFileSync(file, 'utf8'))['handy.jpg']).toMatchObject({ width: 800, height: 1200 });
  });
});

describe('thumb', () => {
  const m: Manifest = {
    'uploads/Foto 1.jpg': { width: 1600, height: 900, thumbs: [480, 960] },
    'uploads/hoch.jpg': { width: 700, height: 900, thumbs: [480, 960] },
    'galerien/a/2.jpg': { width: 1600, height: 1000, thumbs: [480] },
    'uploads/klein.png': { width: 200, height: 200, thumbs: [] },
  };
  it('returns src, srcset and sizes; spaces are encoded, encoded input is understood', () => {
    const t = thumb('/images/uploads/Foto%201.jpg', '100vw', {}, m);
    expect(t).toEqual(thumb('/images/uploads/Foto 1.jpg', '100vw', {}, m));
    expect(t.src).toBe('/images/thumbs/960/uploads/Foto%201.jpg.webp');
    expect(t.srcset).toBe('/images/thumbs/480/uploads/Foto%201.jpg.webp 480w, /images/thumbs/960/uploads/Foto%201.jpg.webp 960w');
    expect(t.sizes).toBe('100vw');
  });
  it('states the real width when the original is smaller than the large thumbnail', () => {
    expect(thumb('/images/uploads/hoch.jpg', '50vw', {}, m).srcset).toContain('hoch.jpg.webp 700w');
  });
  it('offers the full photo for large areas on request', () => {
    expect(thumb('/images/uploads/Foto 1.jpg', '58vw', { original: true }, m).srcset).toContain(', /images/uploads/Foto%201.jpg 1600w');
    expect(thumb('/images/uploads/hoch.jpg', '58vw', { original: true }, m).srcset).not.toContain('/images/uploads/');
  });
  it('needs no srcset for a single width', () => {
    expect(thumb('/images/galerien/a/2.jpg', '33vw', {}, m)).toEqual({ src: '/images/thumbs/480/galerien/a/2.jpg.webp' });
  });
  it('falls back to the original when there is no thumbnail', () => {
    expect(thumb('/images/uploads/klein.png', '100vw', {}, m)).toEqual({ src: '/images/uploads/klein.png' });
    expect(thumb('/images/uploads/neu.jpg', '100vw', {}, m)).toEqual({ src: '/images/uploads/neu.jpg' });
    expect(thumb('/images/uploads/100%.jpg', '100vw', {}, {})).toEqual({ src: '/images/uploads/100%.jpg' });
  });
  it('detects portrait and square pictures', () => {
    expect(isTall('/images/uploads/hoch.jpg', m)).toBe(true);
    expect(isTall('/images/uploads/klein.png', m)).toBe(true);
    expect(isTall('/images/uploads/Foto 1.jpg', m)).toBe(false);
    expect(isTall('/images/uploads/neu.jpg', m)).toBe(false);
  });
  it('knows the dimensions of the original', () => {
    expect(imageSize('/images/uploads/hoch.jpg', m)).toEqual({ width: 700, height: 900 });
    expect(imageSize('/images/uploads/neu.jpg', m)).toEqual({});
  });
});
