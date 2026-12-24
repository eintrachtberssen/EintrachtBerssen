// Strukturierte Daten (schema.org) für Suchmaschinen. Reine Datenblöcke – kein Skript, daher mit der CSP verträglich.
import { SITE } from '../data/site';
import { eventLabel, type Event } from './termine';

type Json = Record<string, unknown>;

/** `abs` macht aus einem Seitenpfad eine vollständige Adresse. */
export function clubJsonLd(abs: (path: string) => string, sameAs: string[] = []): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'SportsClub',
    '@id': `${abs('/')}#verein`,
    name: SITE.name,
    legalName: SITE.legalName,
    url: abs('/'),
    logo: abs('/images/site/wappen.png'),
    image: abs('/images/site/vorschau.jpg'),
    foundingDate: '1946-05-30',
    address: { '@type': 'PostalAddress', streetAddress: 'Zum Sportzentrum 6', postalCode: '49777', addressLocality: 'Klein Berßen', addressCountry: 'DE' },
    ...(sameAs.length ? { sameAs } : {}),
  };
}

export function articleJsonLd(abs: (path: string) => string, post: { id: string; title: string; date: Date; image?: string; description?: string }): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: post.title,
    datePublished: post.date.toISOString().slice(0, 10),
    ...(post.description ? { description: post.description } : {}),
    image: abs(post.image ?? '/images/site/vorschau.jpg'),
    mainEntityOfPage: abs(`/beitrag/${post.id}/`),
    author: { '@type': 'Organization', name: SITE.name, url: abs('/') },
    publisher: { '@type': 'Organization', name: SITE.name, logo: { '@type': 'ImageObject', url: abs('/images/site/wappen.png') } },
  };
}

/** Kommende Termine. Ohne Ort lässt Google einen Termin nicht zu, solche Einträge fehlen hier. */
export function eventsJsonLd(abs: (path: string) => string, events: Event[]): Json {
  const organizer = { '@type': 'SportsClub', '@id': `${abs('/')}#verein`, name: SITE.name, url: abs('/') };
  return {
    '@context': 'https://schema.org',
    '@graph': events.filter((e) => e.place).map((e) => ({
      '@type': e.kind === 'spiel' ? 'SportsEvent' : 'Event',
      name: `${e.bereich}: ${eventLabel(e)}`,
      startDate: e.time ? `${e.date}T${e.time}` : e.date,
      location: { '@type': 'Place', name: e.place, address: e.place },
      organizer,
      url: abs('/verein/termine/'),
    })),
  };
}

/** JSON sicher in ein <script>-Element schreiben: Ein „</script>“ in einem Titel darf den Block nicht beenden. */
export const jsonLdHtml = (data: Json): string => JSON.stringify(data).replace(/</g, '\\u003c');
