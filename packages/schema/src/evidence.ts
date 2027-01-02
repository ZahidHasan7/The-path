import { z } from 'zod';
import { slugSchema } from './taxonomy';

// 05_Schema §A.2, §A.3 and §A.6 evidence_link — the source registry and the
// evidence link. Strict objects; the one-source-of-three rule and the
// level-1–4 grade requirement are schema refinements here.

export const evidenceLevelValues = [
  'l1_quran',
  'l2_sahih_hadith',
  'l3_graded_hadith',
  'l4_seerah_report',
  'l5_scholarly',
  'l6_product',
] as const;
export const evidenceLevelSchema = z.enum(evidenceLevelValues);

export const evidenceKindValues = ['quran', 'narration', 'seerah_report'] as const;
export const evidenceKindSchema = z.enum(evidenceKindValues);

export const licenceStatusValues = [
  'unverified',
  'cleared',
  'cleared_with_attribution',
  'not_redistributable',
  'public_domain',
] as const;
export const licenceStatusSchema = z.enum(licenceStatusValues);

const createdAt = z.iso.datetime().optional();

export const licenceSchema = z
  .strictObject({
    id: z.uuid().optional(),
    code: z.string().min(1),
    sourceWork: z.string().min(1),
    holder: z.string().min(1),
    licenceStatus: licenceStatusSchema,
    termsUrl: z.string().nullable(),
    attributionText: z.string().nullable(),
    redistributionAllowed: z.boolean().optional(),
    notes: z.string().nullable(),
    createdAt,
  })
  .superRefine((l, ctx) => {
    if (
      l.redistributionAllowed === true &&
      !['cleared', 'cleared_with_attribution', 'public_domain'].includes(l.licenceStatus)
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['redistributionAllowed'],
        message: 'redistribution cannot be allowed for licence_status ' + l.licenceStatus,
      });
    }
  });

export const gradeSourceSchema = z.strictObject({
  id: z.uuid().optional(),
  code: z.string().min(1),
  name: z.string().min(1),
  work: z.string().min(1),
  edition: z.string().nullable(),
  permittedAuthority: z.boolean().optional(),
  notes: z.string().nullable(),
  createdAt,
});

export const quranReferenceSchema = z.strictObject({
  id: z.uuid().optional(),
  slug: slugSchema,
  surahNumber: z.number().int().min(1).max(114),
  ayahNumber: z.number().int().min(1),
  ayahLabel: z.string().min(1),
  textAra: z.string().min(1),
  translationText: z.string().nullable(),
  translationId: z.string().nullable(),
  licenceId: z.uuid(),
  createdAt,
});

export const hadithCollectionSchema = z.strictObject({
  id: z.uuid().optional(),
  code: z.string().min(1),
  name: z.string().min(1),
  author: z.string().min(1),
  numberingEdition: z.string().min(1),
  licenceId: z.uuid(),
  levelCeiling: z.enum(['l2_sahih_hadith', 'l3_graded_hadith']),
});

export const narrationSchema = z
  .strictObject({
    id: z.uuid().optional(),
    slug: slugSchema,
    collectionId: z.uuid(),
    bookNumber: z.number().int().nullable(),
    bookLabel: z.string().nullable(),
    hadithNumber: z.number().int(),
    textAra: z.string().min(1),
    textTranslit: z.string().nullable(),
    textEng: z.string().min(1),
    chainSummary: z.string().nullable(),
    narratorCompanion: z.string().nullable(),
    grade: z.string().min(1),
    gradeSourceId: z.uuid(), // §7 rule 1: a grade names its source
    gradeNotes: z.string().nullable(),
    scholarsDiffer: z.boolean().optional(),
    sourceUrl: z.string().nullable(),
    createdAt,
  })
  .superRefine((n, ctx) => {
    if (n.scholarsDiffer === true && (n.gradeNotes === null || n.gradeNotes === '')) {
      ctx.addIssue({
        code: 'custom',
        path: ['gradeNotes'],
        message: 'scholarsDiffer requires gradeNotes (§8 rule 5)',
      });
    }
  });

export const seerahReportSchema = z.strictObject({
  id: z.uuid().optional(),
  slug: slugSchema,
  sourceWork: z.string().min(1),
  author: z.string().min(1),
  volume: z.string().nullable(),
  bookSection: z.string().nullable(),
  pageOrYear: z.string().nullable(),
  reference: z.string().min(1),
  textEng: z.string().min(1),
  textAra: z.string().nullable(),
  licenceId: z.uuid(),
  createdAt,
});

export const evidenceLinkSchema = z
  .strictObject({
    id: z.uuid().optional(),
    contentItemId: z.uuid(),
    versionId: z.uuid(),
    level: evidenceLevelSchema,
    kind: evidenceKindSchema,
    quranReferenceId: z.uuid().nullable(),
    narrationId: z.uuid().nullable(),
    seerahReportId: z.uuid().nullable(),
    sourceWork: z.string().min(1),
    bookChapter: z.string().nullable(),
    referenceNumber: z.string().min(1),
    grade: z.string().nullable(),
    gradeSourceId: z.uuid().nullable(),
    confirmedBy: z.string().min(1),
    quoteSnapshot: z.string().min(1),
    createdAt,
  })
  .superRefine((e, ctx) => {
    const oneSource: Record<string, boolean> = {
      quran: e.quranReferenceId !== null && e.narrationId === null && e.seerahReportId === null,
      narration: e.narrationId !== null && e.quranReferenceId === null && e.seerahReportId === null,
      seerah_report:
        e.seerahReportId !== null && e.quranReferenceId === null && e.narrationId === null,
    };
    if (!oneSource[e.kind]) {
      ctx.addIssue({
        code: 'custom',
        path: ['kind'],
        message: 'kind ' + e.kind + ' requires exactly its one matching source id',
      });
    }
    if (
      !['l5_scholarly', 'l6_product'].includes(e.level) &&
      (e.grade === null || e.gradeSourceId === null)
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['gradeSourceId'],
        message: 'a level 1–4 link requires grade and gradeSourceId (§6 invariant 1)',
      });
    }
  });

export type Licence = z.infer<typeof licenceSchema>;
export type GradeSource = z.infer<typeof gradeSourceSchema>;
export type QuranReference = z.infer<typeof quranReferenceSchema>;
export type HadithCollection = z.infer<typeof hadithCollectionSchema>;
export type Narration = z.infer<typeof narrationSchema>;
export type SeerahReport = z.infer<typeof seerahReportSchema>;
export type EvidenceLink = z.infer<typeof evidenceLinkSchema>;
export type EvidenceLevel = z.infer<typeof evidenceLevelSchema>;
export type EvidenceKind = z.infer<typeof evidenceKindSchema>;
export type LicenceStatus = z.infer<typeof licenceStatusSchema>;
