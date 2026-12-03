import { z } from 'zod';

export const roomIds = ['energy', 'mobility', 'agriculture', 'habitat', 'technology', 'humanity'] as const;
export const years = [2006, 2016, 2026, 2036, 2046] as const;
export type Year = (typeof years)[number];
export type RoomId = (typeof roomIds)[number];

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const content = z.string().trim().min(1);
const sdgs = z.array(z.number().int().min(1).max(17)).min(1).refine((ids) => new Set(ids).size === ids.length);
const localImage = z.string().regex(/^\/images\/[a-z\d/-]+\.(webp|avif|svg)$/);
const date = z.string().refine((value) => {
  if (/^\d{4}$/.test(value)) return true;
  if (/^\d{4}-\d{2}$/.test(value)) return Number(value.slice(5)) >= 1 && Number(value.slice(5)) <= 12;
  return z.iso.date().safeParse(value).success;
});

export const roomSchema = z.object({
  id: z.enum(roomIds), title: content, shortDescription: content, description: content,
  mission: content, color: z.string().regex(/^#[\da-f]{6}$/i), icon: content,
  image: localImage, imageAlt: content, sdgs, badgeId: slug, badgeName: content,
});

export const sourceSchema = z.object({
  title: content, publisher: content, url: z.url({ protocol: /^https$/ }),
  publicationDate: date.nullable(), accessDate: z.iso.date(), supportedClaim: content,
});

export const quizSchema = z.object({
  question: content, options: z.array(content).min(2).max(5),
  correctIndex: z.number().int().nonnegative(), explanation: content,
}).refine(({ options, correctIndex }) => correctIndex < options.length && new Set(options).size === options.length);

export const editorialStatuses = [
  'HISTORICAL FACT', 'CURRENT TECHNOLOGY', 'ANNOUNCED PROJECT', 'SCIENTIFIC PROJECTION', 'IMAGINED FUTURE',
] as const;

export const timelineSchema = z.object({
  year: z.literal(years), title: content, summary: content, description: content, story: content,
  problem: content, innovation: content, image: localImage, imageAlt: content, audioText: content,
  advantages: z.array(content).min(1), limitations: z.array(content).min(1),
  environmentalImpact: content, socialImpact: content, sdgs,
  factualStatus: z.enum(editorialStatuses), sources: z.array(sourceSchema), quiz: quizSchema,
}).superRefine(({ year, factualStatus, sources }, context) => {
  const allowedStatus = {
    2006: ['HISTORICAL FACT'], 2016: ['HISTORICAL FACT'], 2026: ['CURRENT TECHNOLOGY'],
    2036: ['ANNOUNCED PROJECT', 'SCIENTIFIC PROJECTION'], 2046: ['IMAGINED FUTURE'],
  };
  if (!allowedStatus[year].includes(factualStatus)) {
    context.addIssue({ code: 'custom', path: ['factualStatus'], message: 'Statut éditorial incompatible avec cette époque.' });
  }
  if (year === 2046 ? sources.length > 0 : sources.length === 0) {
    context.addIssue({ code: 'custom', path: ['sources'], message: 'Les fiches documentées requièrent des sources. Les fictions sont des créations du musée.' });
  }
  if (year === 2036 && sources.length > 0 && !sources.some((source) => source.publicationDate !== null)) {
    context.addIssue({ code: 'custom', path: ['sources'], message: 'Une perspective de transition doit citer une publication datée.' });
  }
});

export const productSchema = z.object({
  id: slug, slug, roomId: z.enum(roomIds), title: content, shortDescription: content,
  image: localImage, imageAlt: content, sdgs, badgeId: slug,
  timeline: z.array(timelineSchema).length(years.length).refine(
    (timeline) => years.every((year, index) => timeline[index]?.year === year),
    'Les cinq périodes doivent figurer une fois et dans l’ordre chronologique.',
  ),
});

export type Room = z.infer<typeof roomSchema>;
export type Product = z.infer<typeof productSchema>;
export type TimelineEntry = z.infer<typeof timelineSchema>;
export type Source = z.infer<typeof sourceSchema>;
export type Quiz = z.infer<typeof quizSchema>;
