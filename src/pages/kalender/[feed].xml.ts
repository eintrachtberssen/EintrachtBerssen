// Anstehende Termine als RSS-Feed, z. B. /kalender/1-herren.xml – wird beim täglichen Bau neu erzeugt.
import rss from '@astrojs/rss';
import type { APIContext, GetStaticPaths } from 'astro';
import { getEvents, getTrainings } from '../../lib/content';
import { feedEvents, feeds, rssItem } from '../../lib/kalender';
import { berlinToday, upcoming } from '../../lib/termine';
import { SITE } from '../../data/site';
import { url } from '../../lib/url';

export const getStaticPaths = (() => feeds().map((feed) => ({ params: { feed: feed.slug }, props: { feed } }))) satisfies GetStaticPaths;

export async function GET({ props, site }: APIContext) {
  const { feed } = props as { feed: ReturnType<typeof feeds>[number] };
  const home = new URL(url('/'), site).href;
  const events = upcoming(feedEvents(await getEvents(), feed, await getTrainings()), berlinToday());
  return rss({
    title: `${SITE.name} – ${feed.title}`,
    description: `Anstehende Spiele und Termine: ${feed.title}`,
    site: home,
    customData: '<language>de-de</language>',
    items: events.map((e) => rssItem(e, home)),
  });
}
