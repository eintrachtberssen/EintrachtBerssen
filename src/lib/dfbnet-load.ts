// DFBnet-Spielplan beim Bau einlesen (Datei aus dem CMS-Bereich „DFBnet-Spielplan“, liegt unter public/).
import { existsSync, readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { DfbnetError, decodeExport, parseTable, readGames, toEvents, type TeamMap } from './dfbnet';
import type { Event } from './termine';

export type DfbnetConfig = { datei?: string | null; mannschaften?: TeamMap | null };

export function loadDfbnetEvents(config: DfbnetConfig, publicDir = 'public'): Event[] {
  const datei = config.datei?.trim();
  if (!datei) return [];
  const root = resolve(publicDir);
  const file = resolve(root, `.${datei.startsWith('/') ? '' : '/'}${decodeURI(datei)}`);
  if (!file.startsWith(root + sep)) throw new DfbnetError(`DFBnet-Spielplan: ungültiger Dateipfad „${datei}“.`);
  if (!existsSync(file)) throw new DfbnetError(`DFBnet-Spielplan: Datei „${datei}“ nicht gefunden – im CMS unter „DFBnet-Spielplan“ neu hochladen.`);
  const games = readGames(parseTable(decodeExport(new Uint8Array(readFileSync(file)))));
  return toEvents(games, config.mannschaften ?? []);
}
