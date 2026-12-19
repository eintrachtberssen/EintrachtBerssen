import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BEREICHE, TAGS } from '../src/data/tags';

const yml = readFileSync(new URL('../.pages.yml', import.meta.url), 'utf8');
/** Werte-Liste des Feldes `name` innerhalb der Collection `collection` (einfacher Textvergleich, kein YAML-Parser nötig). */
function values(collection: string, name: string): string[] {
  const block = yml.split(`\n  - name: ${collection}\n`)[1].split('\n  - name: ')[0];
  const field = block.split(`- name: ${name}\n`)[1];
  return JSON.parse(/values: (\[.*\])/.exec(field)![1]);
}

describe('Pages CMS (.pages.yml)', () => {
  it('Beitrags-Tags stimmen mit src/data/tags.ts überein', () => {
    expect(values('posts', 'tags')).toEqual([...TAGS]);
  });
  it('Termin-Bereiche stimmen mit BEREICHE überein', () => {
    expect(values('termine', 'bereich')).toEqual([...BEREICHE]);
  });
});
