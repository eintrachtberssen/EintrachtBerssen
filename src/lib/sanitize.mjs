// HTML aus der Eingabemaske bereinigen: <script>, Event-Handler (onclick=…), style, iframes und
// gefährliche Links (javascript: …) werden entfernt. Erlaubt bleibt normales Text-HTML
// (Absätze, Überschriften, Listen, Tabellen, Bilder, Links) und der Platzhalter <div class="consent-embed">.
import { unified } from 'unified';
import rehypeParse from 'rehype-parse';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import rehypeStringify from 'rehype-stringify';

/** @type {import('rehype-sanitize').Options} */
export const sanitizeSchema = {
  ...defaultSchema,
  // Überschriften-IDs nicht mit „user-content-“ verfremden (es gibt keine Kommentarfunktion, die kollidieren könnte)
  clobberPrefix: '',
  clobber: [],
  attributes: {
    ...defaultSchema.attributes,
    '*': [...(defaultSchema.attributes['*'] ?? []), 'dir'],
    a: [...(defaultSchema.attributes.a ?? []), 'target', 'rel', 'title'],
    img: [...(defaultSchema.attributes.img ?? []), 'loading', 'decoding', 'width', 'height', 'title'],
    div: [...(defaultSchema.attributes.div ?? []), ['className', 'consent-embed'], 'dataKind', 'dataSrc'],
    td: [...(defaultSchema.attributes.td ?? []), 'colSpan', 'rowSpan'],
    th: [...(defaultSchema.attributes.th ?? []), 'colSpan', 'rowSpan', 'scope'],
  },
  protocols: {
    ...defaultSchema.protocols,
    href: ['http', 'https', 'mailto', 'tel'],
    src: ['http', 'https'],
  },
};

const processor = unified()
  .use(rehypeParse, { fragment: true })
  .use(rehypeSanitize, sanitizeSchema)
  .use(rehypeStringify);

/** Bereinigt ein HTML-Fragment (z. B. die Ausgabe von marked). */
export function sanitizeHtml(html) {
  return String(processor.processSync(String(html ?? '')));
}
