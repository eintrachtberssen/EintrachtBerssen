import { defineCollection, z } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { TAGS, BEREICHE } from './data/tags';
import { parseContacts } from './lib/contacts';
import { gallerySchema } from './lib/schemas';
import { parseTime } from './lib/termine';

const posts = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    tags: z.array(z.enum(TAGS)).nullish().transform((t) => t ?? []),
    image: z.string().nullish().transform((v) => v || undefined),
    gallery: z.array(z.string()).nullish().transform((g) => g ?? []),
    legacyId: z.number().optional(),
  }),
});

const sections = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/sections' }),
  schema: z.object({
    title: z.string(),
    image: z.string().nullish().transform((v) => v || undefined),
    untertitel: z.string().nullish().transform((v) => v?.trim() || undefined),
    training: z.string().nullish().transform((v) => v || undefined),
    spielplan: z.string().nullish().transform((v) => v || undefined),
    fussballde: z.string().nullish().transform((v) => v || undefined),
    tabelle: z.string().nullish().transform((v) => v || undefined),
    meinspielplan: z.string().nullish().transform((v) => v || undefined),
    meinspielplanTeam: z.string().nullish().transform((v) => v?.trim() || undefined),
  }),
});

// Termine und Spiele (Pages CMS „Termine“). Tolerant gegenüber leeren Feldern aus der Eingabemaske.
const opt = z.string().nullish().transform((v) => v?.trim() || undefined);
const goals = z.preprocess((v) => (v === '' || v === null || v === undefined ? undefined : Number(v)), z.number().int().min(0).optional());
const termine = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/termine' }),
  schema: z.object({
    title: z.string(),
    art: z.enum(['Termin', 'Spiel']).nullish().transform((v) => v ?? 'Termin'),
    bereich: z.enum(BEREICHE as [string, ...string[]]),
    date: z.coerce.date(),
    time: z.unknown().transform(parseTime),
    ort: opt,
    gegner: opt,
    heim: z.enum(['Heim', 'Auswärts']).nullish().transform((v) => v ?? undefined),
    toreWir: goals,
    toreGegner: goals,
    spielkennung: z.coerce.string().nullish().transform((v) => v?.trim() || undefined),
  }),
});

const galleries = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/galleries' }),
  schema: gallerySchema,
});

const pages = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/pages' }),
  schema: z.object({ title: z.string() }),
});

const contacts = defineCollection({
  loader: file('./src/data/contacts.json', { parser: parseContacts }),
  schema: z.object({
    group: z.string(),
    name: z.string(),
    role: z.string().default(''),
    phone: z.string().nullish(),
    email: z.string().nullish(),
    image: z.string().nullish(),
    order: z.number().default(0),
  }),
});

export const collections = { posts, sections, termine, galleries, pages, contacts };
