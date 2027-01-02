import { z } from 'zod';
import { slugSchema } from './taxonomy';

// 05_Schema §A.5, §A.6, §A.7, §A.8 — content items, versions, joins, practices,
// governance and release bookkeeping. Strict objects throughout (04_TRD §8.3).

export const contentStatusValues = [
  'draft',
  'in_review',
  'approved',
  'published',
  'corrected',
  'retired',
  'rejected',
] as const;
export const contentStatusSchema = z.enum(contentStatusValues);

// Closed enum: exactly §8's eight values. 'sunnah' is not one of them.
export const practiceLevelValues = [
  'fard',
  'sunnah_muakkadah',
  'sunnah_ghayr_muakkadah',
  'mustahabb',
  'mubah',
  'adab',
  'historical_only',
  'contextual',
] as const;
export const practiceLevelSchema = z.enum(practiceLevelValues);

export const reviewStageValues = [
  'content_check',
  'evidence_check',
  'grading_check',
  'final_signoff',
] as const;
export const reviewStageSchema = z.enum(reviewStageValues);

export const reviewDecisionValues = ['approved', 'rejected', 'needs_changes'] as const;
export const reviewDecisionSchema = z.enum(reviewDecisionValues);

export const errataActionValues = ['corrected', 'retracted'] as const;
export const errataActionSchema = z.enum(errataActionValues);

const createdAt = z.iso.datetime().optional();

export const contentKindValues = [
  'narrative',
  'practice_set',
  'timeline_entry',
  'situation_response',
] as const;
export const contentKindSchema = z.enum(contentKindValues);

export const effortValues = ['low', 'medium', 'high'] as const;
export const effortSchema = z.enum(effortValues);

export const contentItemSchema = z.strictObject({
  id: z.uuid().optional(),
  slug: slugSchema,
  kind: contentKindSchema,
  currentVersionId: z.uuid().nullable(),
  createdAt,
  updatedAt: z.iso.datetime().optional(),
});

const unreviewedStatuses = ['draft', 'in_review', 'rejected'];

export const contentItemVersionSchema = z
  .strictObject({
    id: z.uuid().optional(),
    contentItemId: z.uuid(),
    versionNumber: z.number().int().min(1),
    status: contentStatusSchema.optional(),
    title: z.string().min(1),
    titleAr: z.string().nullable(),
    knowMd: z.string().min(1),
    understandMd: z.string().min(1),
    liveMd: z.string().min(1),
    contextMd: z.string().nullable(),
    applicability: z.string().nullable(),
    conditions: z.string().nullable(),
    scholarlyNotes: z.string().nullable(),
    derivationNotes: z.string().nullable(),
    isGenerated: z.boolean().optional(),
    sourceYamlPath: z.string().min(1),
    contentHash: z.string().min(1),
    reviewedBy: z.string().nullable(),
    reviewedAt: z.iso.datetime().nullable(),
    publishedAt: z.iso.datetime().nullable(),
    supersedesVersionId: z.uuid().nullable(),
    createdAt,
    updatedAt: z.iso.datetime().optional(),
  })
  .superRefine((v, ctx) => {
    const status = v.status ?? 'draft';
    if (!unreviewedStatuses.includes(status) && (v.reviewedBy === null || v.reviewedAt === null)) {
      ctx.addIssue({
        code: 'custom',
        path: ['reviewedBy'],
        message: 'status ' + status + ' requires reviewedBy and reviewedAt',
      });
    }
    if (v.isGenerated === true && !unreviewedStatuses.includes(status)) {
      ctx.addIssue({
        code: 'custom',
        path: ['isGenerated'],
        message: 'an AI-generated version can only be draft, in_review or rejected (§6 inv 3)',
      });
    }
  });

export const itemSituationSchema = z.strictObject({
  versionId: z.uuid(),
  situationId: z.uuid(),
  weight: z.number().int().min(1).max(10).optional(),
});

export const itemTimeBandSchema = z.strictObject({
  versionId: z.uuid(),
  timeBandId: z.uuid(),
});

export const itemTraitSchema = z.strictObject({
  versionId: z.uuid(),
  characterTraitId: z.uuid(),
  weight: z.number().int().min(1).max(10).optional(),
});

export const itemEventSchema = z.strictObject({
  versionId: z.uuid(),
  eventId: z.uuid(),
});

const productAssignedLevels = ['historical_only', 'contextual'];

export const practiceSchema = z
  .strictObject({
    id: z.uuid().optional(),
    versionId: z.uuid(),
    slug: slugSchema,
    title: z.string().min(1),
    practiceLevel: practiceLevelSchema,
    levelSourceId: z.uuid().nullable(),
    school: z.string().nullable(),
    conditions: z.string().nullable(),
    durationHint: z.string().nullable(),
    effort: effortSchema.nullable(),
    isProductRecommendation: z.boolean().optional(),
    derivationNote: z.string().nullable(),
    orderIndex: z.number().int().optional(),
    createdAt,
  })
  .superRefine((p, ctx) => {
    if (!productAssignedLevels.includes(p.practiceLevel) && p.levelSourceId === null) {
      ctx.addIssue({
        code: 'custom',
        path: ['levelSourceId'],
        message: 'practice_level ' + p.practiceLevel + ' requires levelSourceId (§8 rule 2)',
      });
    }
    if (p.practiceLevel === 'contextual' && (p.conditions === null || p.conditions === '')) {
      ctx.addIssue({
        code: 'custom',
        path: ['conditions'],
        message: 'contextual practice requires conditions (§8 rule 3)',
      });
    }
    if (
      p.isProductRecommendation === true &&
      (p.derivationNote === null || p.derivationNote === '')
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['derivationNote'],
        message: 'a product recommendation requires derivationNote (§6 invariant 2)',
      });
    }
  });

export const practiceStepSchema = z.strictObject({
  id: z.uuid().optional(),
  practiceId: z.uuid(),
  orderIndex: z.number().int().min(1),
  text: z.string().min(1),
});

export const practiceEvidenceLinkSchema = z.strictObject({
  practiceId: z.uuid(),
  evidenceLinkId: z.uuid(),
});

export const reviewRecordSchema = z.strictObject({
  id: z.uuid().optional(),
  versionId: z.uuid(),
  stage: reviewStageSchema,
  decision: reviewDecisionSchema,
  reviewer: z.string().min(1),
  reviewerRole: z.enum(['author', 'reviewer', 'lead']).nullable(),
  notes: z.string().nullable(),
  decidedAt: z.iso.datetime().optional(),
});

export const errataEntrySchema = z.strictObject({
  id: z.uuid().optional(),
  contentItemSlug: slugSchema,
  versionNumber: z.number().int(),
  action: errataActionSchema,
  reason: z.string().min(1),
  note: z.string().min(1),
  fixedInVersionNumber: z.number().int().nullable(),
  publishedAt: z.iso.datetime().optional(),
});

export const MAX_RELEASE_BYTES = 26214400; // §39: 25 MB

export const releaseSchema = z.strictObject({
  id: z.uuid().optional(),
  bundleVersion: z.string().min(1),
  schemaVersion: z.number().int(),
  contentHash: z.string().min(1),
  url: z.string().min(1),
  sizeBytes: z.number().int().min(1).max(MAX_RELEASE_BYTES),
  itemCount: z.number().int(),
  evidenceLinkCount: z.number().int(),
  notes: z.string().nullable(),
  status: z.enum(['ready', 'active', 'retired']).optional(),
  minSupportedBundleVersion: z.string().nullable(),
  createdAt,
});

export const releaseErrataSchema = z.strictObject({
  releaseId: z.uuid(),
  errataId: z.uuid(),
});

export type ContentItem = z.infer<typeof contentItemSchema>;
export type ContentItemVersion = z.infer<typeof contentItemVersionSchema>;
export type ItemSituation = z.infer<typeof itemSituationSchema>;
export type ItemTimeBand = z.infer<typeof itemTimeBandSchema>;
export type ItemTrait = z.infer<typeof itemTraitSchema>;
export type ItemEvent = z.infer<typeof itemEventSchema>;
export type Practice = z.infer<typeof practiceSchema>;
export type PracticeStep = z.infer<typeof practiceStepSchema>;
export type PracticeEvidenceLink = z.infer<typeof practiceEvidenceLinkSchema>;
export type ReviewRecord = z.infer<typeof reviewRecordSchema>;
export type ErrataEntry = z.infer<typeof errataEntrySchema>;
export type Release = z.infer<typeof releaseSchema>;
export type ReleaseErrata = z.infer<typeof releaseErrataSchema>;
export type ContentStatus = z.infer<typeof contentStatusSchema>;
export type PracticeLevel = z.infer<typeof practiceLevelSchema>;
export type ReviewStage = z.infer<typeof reviewStageSchema>;
export type ReviewDecision = z.infer<typeof reviewDecisionSchema>;
export type ErrataAction = z.infer<typeof errataActionSchema>;
