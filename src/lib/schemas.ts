import { z } from 'astro/zod';
import { safeHref } from './safe-url.mjs';

/** Fotoalben: tolerant gegenüber leeren Feldern aus der Eingabemaske. */
export const gallerySchema = z.object({
  title: z.string(),
  year: z.coerce.number().int(),
  images: z.array(z.string()).nullish().transform((v) => v ?? []),
  description: z.string().nullish().transform((v) => v?.trim() || undefined),
});

const str = z.string().nullish().transform((v) => v?.trim() || undefined);
const list = <T extends z.ZodTypeAny>(t: T) => z.array(t).nullish().transform((v) => v ?? []);

/** Sportgelände (src/data/sportgelaende.json), tolerant gegenüber leeren Feldern aus der Eingabemaske. */
export const sportgelaendeSchema = z.object({
  intro: str,
  image: str,
  facts: list(z.object({ value: z.coerce.string(), label: z.string() })),
  areas: list(
    z.object({
      title: z.string().nullish(),
      subtitle: str,
      image: str,
      text: str,
      features: list(z.string()),
      isNew: z.boolean().nullish().transform((v) => v ?? false),
      link: str,
      linkLabel: str,
    }),
  ).transform((areas) => areas.filter((a): a is typeof a & { title: string } => Boolean(a.title?.trim()))),
});

/** Downloads (src/data/downloads.json): Datei-Upload oder externer Link; unvollständige Einträge werden ausgelassen. */
export const downloadsSchema = z
  .object({
    downloads: list(
      z.object({
        category: str,
        title: str,
        file: str,
        url: str,
        note: str,
      }),
    ),
  })
  .transform(({ downloads }) =>
    downloads
      // Nur Seitenpfade oder http(s)-Links – javascript: & Co. werden verworfen
      .map((d) => ({ ...d, href: safeHref(d.file ?? d.url) }))
      .filter((d) => d.title && d.href && (d.href.startsWith('/') || /^https?:/i.test(d.href)))
      .map((d) => ({ category: d.category ?? 'Weitere Dokumente', title: d.title!, href: d.href!, note: d.note })),
  );

/** Seite „Mitglied werden“ (src/data/mitglied.json), tolerant gegenüber leeren Feldern aus der Eingabemaske. */
export const mitgliedSchema = z.object({
  intro: str,
  beitraege: list(z.object({
    betrag: z.coerce.string().nullish().transform((v) => v?.trim() || undefined),
    gruppe: str,
    zusatz: str,
    hervorheben: z.boolean().nullish().transform((v) => v ?? false),
  })).transform((l) => l.filter((b): b is typeof b & { betrag: string; gruppe: string } => Boolean(b.betrag && b.gruppe))),
  schritte: list(z.object({ titel: str, text: str }))
    .transform((l) => l.filter((s): s is typeof s & { titel: string } => Boolean(s.titel))),
});

/** Nur echte Webadressen (http/https) – javascript: & Co. und Seitenpfade werden verworfen. */
const webLink = str.transform((v) => { const h = safeHref(v); return h && /^https?:\/\//i.test(h) ? h : undefined; });

/** Partner-Leiste und Facebook-Link (src/data/partner.json); Einträge ohne Namen werden ausgelassen. */
export const partnerSchema = z.object({
  facebook: webLink,
  partner: list(z.object({ name: str, logo: str, link: webLink }))
    .transform((l) => l.filter((p): p is typeof p & { name: string } => Boolean(p.name))),
});
