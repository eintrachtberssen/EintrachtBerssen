import { describe, expect, it } from 'vitest';
import { textLines } from '../src/lib/text';

describe('textLines', () => {
  it('turns <br> (any spelling) and newlines into separate lines', () => {
    expect(textLines('Schlüssel:<br>Eintracht: S. U.<BR/>Stavern: A. G.\nEisten: P. H.').map((l) => l.map((s) => s.text).join(''))).toEqual([
      'Schlüssel:', 'Eintracht: S. U.', 'Stavern: A. G.', 'Eisten: P. H.',
    ]);
  });
  it('keeps other HTML as plain text (no injection)', () => {
    expect(textLines('<b>fett</b> <script>x</script>')).toEqual([[{ text: '<b>fett</b> <script>x</script>' }]]);
  });
  it('makes URLs clickable', () => {
    expect(textLines('Infos: https://example.org/halle')[0]).toEqual([{ text: 'Infos: ' }, { text: 'https://example.org/halle', href: 'https://example.org/halle' }]);
  });
  it('drops empty trailing lines but keeps intentional blank lines in between', () => {
    expect(textLines('a<br><br>b<br>').map((l) => l.map((s) => s.text).join(''))).toEqual(['a', '', 'b']);
  });
});
