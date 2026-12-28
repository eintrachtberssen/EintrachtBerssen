import { getCollection, type CollectionEntry } from 'astro:content';
import { sortByDate, isPublished } from './posts';
import { TAGS, type Tag } from '../data/tags';

export type Post = CollectionEntry<'posts'>;

export async function getPosts(): Promise<Post[]> {
  // Beiträge mit Datum in der Zukunft erscheinen erst an diesem Tag (täglicher Neubau, siehe deploy.yml)
  return sortByDate(await getCollection('posts', (p) => isPublished(p)));
}

/** Ansprechpartner in der Reihenfolge der Eingabemaske (wichtig z. B. für den Vorstand). */
export async function getContacts(): Promise<CollectionEntry<'contacts'>[]> {
  return (await getCollection('contacts')).sort((a, b) => a.data.order - b.data.order);
}

/** Tags in fester Reihenfolge, die mindestens einen Beitrag haben. */
export function usedTags(posts: Post[]): Tag[] {
  const used = new Set(posts.flatMap((p) => p.data.tags));
  return TAGS.filter((t) => used.has(t));
}

export const PAGE_SIZE = 12;

// Termine aus dem CMS, Volleyball von meinspielplan.de, DFBnet und Kalender der Alten Herren, einmal pro Bau geladen.
import { getEntry } from 'astro:content';
import { marked } from 'marked';
import { sanitizeHtml } from './sanitize.mjs';
import { loadPlan } from './meinspielplan';
import { byDate, fromCms, fromMeinspielplan, mergeEvents, type Event } from './termine';
import { loadDfbnetEvents } from './dfbnet-load';
import { loadKalender, type Kalender } from './teamkalender';
import { KALENDER_TEAM } from './kalender';
import dfbnetConfig from '../data/dfbnet.json';

let kalenderPromise: Promise<Kalender> | undefined;
/** Kalender der Alten Herren; die Adresse steht nur als Secret in GitHub Actions. */
const getKalender = () => (kalenderPromise ??= loadKalender(process.env.AH_KALENDER_URL, KALENDER_TEAM.bereich));

/** Training aus dem Kalender. Bewusst getrennt von getEvents(), damit es nur im Abo inkl. Training erscheint. */
export const getTrainings = async (): Promise<Event[]> => [...(await getKalender()).trainings].sort(byDate);

let eventsPromise: Promise<Event[]> | undefined;
export function getEvents(): Promise<Event[]> {
  eventsPromise ??= (async () => {
    const entries = await getCollection('termine');
    const cms = fromCms(await Promise.all(entries.map(async (e) => ({
      id: e.id, data: e.data, bodyHtml: e.body?.trim() ? sanitizeHtml(await marked.parse(e.body)) : undefined,
    }))));
    const vb = await getEntry('sections', 'volleyball');
    const team = vb?.data.meinspielplanTeam;
    const plan = team ? await loadPlan(vb?.data.meinspielplan) : undefined;
    // DFBnet: kaputte Datei oder Schiedsrichter-Daten → Bau bricht mit Meldung ab (Website bleibt auf altem Stand)
    const dfbnet = loadDfbnetEvents(dfbnetConfig);
    return mergeEvents(cms, plan && team ? fromMeinspielplan(plan, team) : [], dfbnet, (await getKalender()).events);
  })();
  return eventsPromise;
}
