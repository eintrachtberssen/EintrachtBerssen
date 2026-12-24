/**
 * Kurze Trainingszeiten für den Kopf der Mannschaftsseite, z. B. ["Dienstag 19 Uhr", "Freitag 18:30 Uhr"].
 * Ausführliche Texte (Überschriften, viele oder lange Zeilen wie beim Tennis) passen dort nicht
 * und stehen nur in der Seitenleiste – dann ist das Ergebnis leer.
 */
export function trainingChips(text?: string): string[] {
  if (!text || /<h\d|^#/im.test(text)) return [];
  const lines = text
    .split(/<br\s*\/?>|\n/i)
    .map((l) => l.replace(/<[^>]+>/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '').replace(/^\s*[-•]\s+/, '').trim())
    .filter(Boolean);
  return lines.length <= 3 && lines.every((l) => l.length <= 60) ? lines : [];
}
