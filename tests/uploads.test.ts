import { describe, expect, it } from 'vitest';
import sharp from 'sharp';
import { mkdtempSync, mkdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { optimizeImages } from '../scripts/optimize-uploads.mjs';

describe('optimizeImages', () => {
  it('shrinks large phone photos to max 1600px wide and leaves small ones alone', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'uploads-'));
    mkdirSync(join(dir, 'sub'));
    await sharp({ create: { width: 4000, height: 3000, channels: 3, background: '#c00' } }).jpeg({ quality: 95 }).toFile(join(dir, 'sub', 'Handy Foto.JPG'));
    await sharp({ create: { width: 800, height: 600, channels: 3, background: '#0c0' } }).png().toFile(join(dir, 'klein.png'));
    const before = statSync(join(dir, 'klein.png')).mtimeMs;
    const n = await optimizeImages(dir);
    expect(n).toBe(1);
    expect((await sharp(join(dir, 'sub', 'Handy Foto.JPG')).metadata()).width).toBe(1600);
    expect(statSync(join(dir, 'klein.png')).mtimeMs).toBe(before);
  });
  it('removes metadata such as the GPS position from small photos and keeps the picture upright', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'uploads-'));
    const file = join(dir, 'handy.jpg');
    await sharp({ create: { width: 900, height: 600, channels: 3, background: '#00c' } })
      .withExif({ IFD0: { Make: 'Handy' }, IFD3: { GPSLatitude: '52/1 48/1 0/1', GPSLatitudeRef: 'N' } })
      .withMetadata({ orientation: 6 }).jpeg().toFile(file);
    expect((await sharp(file).metadata()).exif).toBeDefined();
    expect(await optimizeImages(dir)).toBe(1);
    const after = await sharp(file).metadata();
    expect(after.exif).toBeUndefined();
    expect([after.width, after.height, after.orientation]).toEqual([600, 900, undefined]);
    expect(await optimizeImages(dir)).toBe(0); // zweiter Lauf ändert nichts mehr
  });
  it('does nothing for a missing folder', async () => {
    expect(await optimizeImages('/gibt/es/nicht')).toBe(0);
  });
});
