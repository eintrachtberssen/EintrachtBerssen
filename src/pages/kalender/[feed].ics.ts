// Kalender zum Abonnieren (webcal/iCal), z. B. /kalender/1-herren.ics – wird beim täglichen Bau neu erzeugt.
import type { APIContext, GetStaticPaths } from 'astro';
import { getEvents, getTrainings } from '../../lib/content';
import { feedEvents, feeds, toIcs } from '../../lib/kalender';
import { berlinToday } from '../../lib/termine';
import { SITE } from '../../data/site';
import { url } from '../../lib/url';

export const getStaticPaths = (() => feeds().map((feed) => ({ params: { feed: feed.slug }, props: { feed } }))) satisfies GetStaticPaths;

/** Vergangene Spiele bleiben eine Weile drin (mit Ergebnis), damit sie nicht sofort aus dem Kalender verschwinden. */
const KEEP_DAYS = 120;

export async function GET({ props, site }: APIContext) {
  const { feed } = props as { feed: ReturnType<typeof feeds>[number] };
  const since = new Date(`${berlinToday()}T00:00:00Z`);
  since.setUTCDate(since.getUTCDate() - KEEP_DAYS);
  const from = since.toISOString().slice(0, 10);
  const events = feedEvents(await getEvents(), feed, await getTrainings()).filter((e) => e.date >= from);
  const body = toIcs(events, { name: `${SITE.name} – ${feed.title}`, site: new URL(url('/'), site).href, now: new Date() });
  return new Response(body, { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } });
}
