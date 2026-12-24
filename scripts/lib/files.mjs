import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

/** Alle Dateien unterhalb eines Ordners. */
export function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

/** Führt fn für alle Einträge aus, höchstens `limit` gleichzeitig (Bilder brauchen viel Arbeitsspeicher). */
export async function eachParallel(items, fn, limit = 4) {
  const queue = [...items];
  await Promise.all(Array.from({ length: limit }, async () => {
    while (queue.length) await fn(queue.shift());
  }));
}
