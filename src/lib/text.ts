import { linkify } from './gallery';

/**
 * Freitext aus der Eingabemaske sicher aufbereiten: <br> (jede Schreibweise) und Enter werden zu
 * Zeilen, URLs zu Links. Anderes HTML bleibt reiner Text (keine Einschleusung).
 */
export function textLines(text: string): { text: string; href?: string }[][] {
  const lines = text.split(/<br\s*\/?>|\r?\n/i);
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  return lines.map((l) => (l.trim() ? linkify(l.trim()) : []));
}
