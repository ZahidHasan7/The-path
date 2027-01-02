import { z } from 'zod';
import {
  contentKindSchema,
  contentStatusSchema,
  effortSchema,
  practiceLevelSchema,
} from './content';
import { evidenceKindSchema, evidenceLevelSchema } from './evidence';
import { bandPositionSchema, dateConfidenceSchema } from './taxonomy';

// 05_Schema Part E — the bundle wire format between the authoring DB and the
// client. One strict schema; changing a field name here is a client release.

export const bundleSituationSchema = z.strictObject({
  code: z.string().min(1),
  label: z.string().min(1),
  labelAr: z.string().nullable(),
  v1: z.boolean(),
});

export const bundleTimeBandSchema = z.strictObject({
  position: bandPositionSchema,
  label: z.string().min(1),
  startsAt: z.string().min(1),
  endsAt: z.string().min(1),
  priority: z.number().int().min(1).max(8),
  enabled: z.boolean(),
});

export const bundleTraitSchema = z.strictObject({
  code: z.string().min(1),
  label: z.string().min(1),
});

export const bundlePeriodSchema = z.strictObject({
  code: z.string().min(1),
  name: z.string().min(1),
  orderIndex: z.number().int(),
});

export const bundleCountsSchema = z.strictObject({
  items: z.number().int(),
  practices: z.number().int(),
  evidenceLinks: z.number().int(),
  events: z.number().int(),
});

export const bundleEventSchema = z.strictObject({
  slug: z.string().min(1),
  title: z.string().min(1),
  periodCode: z.string().min(1),
  orderIndex: z.number().int(),
  dateConfidence: dateConfidenceSchema,
  hijriYear: z.number().int().nullable(),
  context: z.string().nullable(),
  significance: z.string().nullable(),
});

export const bundleItemSchema = z.strictObject({
  id: z.string().min(1),
  kind: contentKindSchema,
  status: contentStatusSchema,
  title: z.string().min(1),
  titleAr: z.string().nullable(),
  know: z.string().min(1),
  understand: z.string().min(1),
  live: z.string().min(1),
  context: z.string().nullable(),
  applicability: z.string().nullable(),
  conditions: z.string().nullable(),
  scholarlyNotes: z.string().nullable(),
  bandCodes: z.array(bandPositionSchema),
  situationCodes: z.array(z.string()),
  traitCodes: z.array(z.string()),
  eventSlugs: z.array(z.string()),
  practiceIds: z.array(z.string()),
  evidenceIds: z.array(z.string()),
  versionNumber: z.number().int().min(1),
});

export const bundlePracticeSchema = z.strictObject({
  id: z.string().min(1),
  itemId: z.string().min(1),
  title: z.string().min(1),
  steps: z.array(z.string()),
  practiceLevel: practiceLevelSchema,
  levelSourceLabel: z.string().nullable(),
  conditions: z.string().nullable(),
  durationHint: z.string().nullable(),
  effort: effortSchema.nullable(),
  isProductRecommendation: z.boolean(),
  derivationNote: z.string().nullable(),
});

export const bundleEvidenceSchema = z.strictObject({
  id: z.string().min(1),
  itemId: z.string().min(1),
  level: evidenceLevelSchema,
  kind: evidenceKindSchema,
  quoteAr: z.string(),
  quoteEn: z.string(),
  sourceWork: z.string().min(1),
  bookChapter: z.string().nullable(),
  referenceNumber: z.string().min(1),
  grade: z.string().nullable(),
  gradeSource: z.string().nullable(),
  confirmedBy: z.string().min(1),
  attributionText: z.string().nullable(),
});

export const bundleSchema = z.strictObject({
  schemaVersion: z.literal(1),
  bundleVersion: z.string().min(1),
  generatedAt: z.iso.datetime(),
  contentHash: z.string().min(1),
  counts: bundleCountsSchema,
  taxonomy: z.strictObject({
    situations: z.array(bundleSituationSchema),
    timeBands: z.array(bundleTimeBandSchema),
    traits: z.array(bundleTraitSchema),
    periods: z.array(bundlePeriodSchema),
  }),
  events: z.array(bundleEventSchema),
  items: z.array(bundleItemSchema),
  practices: z.array(bundlePracticeSchema),
  evidence: z.array(bundleEvidenceSchema),
});

export type Bundle = z.infer<typeof bundleSchema>;
export type BundleSituation = z.infer<typeof bundleSituationSchema>;
export type BundleTimeBand = z.infer<typeof bundleTimeBandSchema>;
export type BundleTrait = z.infer<typeof bundleTraitSchema>;
export type BundlePeriod = z.infer<typeof bundlePeriodSchema>;
export type BundleCounts = z.infer<typeof bundleCountsSchema>;
export type BundleEvent = z.infer<typeof bundleEventSchema>;
export type BundleItem = z.infer<typeof bundleItemSchema>;
export type BundlePractice = z.infer<typeof bundlePracticeSchema>;
export type BundleEvidence = z.infer<typeof bundleEvidenceSchema>;
