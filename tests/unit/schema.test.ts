import { describe, expect, it } from 'vitest';
import {
  bundleSchema,
  characterTraitSchema,
  contentItemSchema,
  contentItemVersionSchema,
  contextVectorSchema,
  errataEntrySchema,
  eventSchema,
  evidenceLinkSchema,
  gradeSourceSchema,
  hadithCollectionSchema,
  itemEventSchema,
  itemSituationSchema,
  itemTimeBandSchema,
  itemTraitSchema,
  licenceSchema,
  narrationSchema,
  periodSchema,
  practiceEvidenceLinkSchema,
  practiceSchema,
  practiceStepSchema,
  quranReferenceSchema,
  releaseErrataSchema,
  releaseSchema,
  reviewRecordSchema,
  seerahReportSchema,
  situationSchema,
  timeBandEnabledSchema,
  timeBandSchema,
} from '@seerah/schema';
import type { Bundle } from '@seerah/schema';

// 06_Plan 1.11 — every zod schema is strict, rejects unknown keys, and mirrors
// the DDL constraints of 05_Schema and the Part E bundle shape.

const U1 = '00000000-0000-4000-8000-000000000001';
const U2 = '00000000-0000-4000-8000-000000000002';
const U3 = '00000000-0000-4000-8000-000000000003';
const U4 = '00000000-0000-4000-8000-000000000004';
const U5 = '00000000-0000-4000-8000-000000000005';
const TS = '2027-01-01T00:00:00Z';

const validFixture: Bundle = {
  schemaVersion: 1,
  bundleVersion: '2027-01-01-1',
  generatedAt: TS,
  contentHash: 'sha256:FIXTURE',
  counts: { items: 1, practices: 1, evidenceLinks: 1, events: 1 },
  taxonomy: {
    situations: [{ code: 'anger', label: 'Anger', labelAr: null, v1: true }],
    timeBands: [
      {
        position: 'morning',
        label: 'Morning',
        startsAt: 'sunrise',
        endsAt: 'dhuhr',
        priority: 3,
        enabled: true,
      },
    ],
    traits: [{ code: 'self-control', label: 'Self-control' }],
    periods: [{ code: 'early-makkah', name: 'Early Makkah', orderIndex: 1 }],
  },
  events: [
    {
      slug: 'hijrah-to-madinah',
      title: 'FIXTURE-event',
      periodCode: 'early-makkah',
      orderIndex: 7,
      dateConfidence: 'disputed',
      hijriYear: null,
      context: 'FIXTURE-context',
      significance: 'FIXTURE-significance',
    },
  ],
  items: [
    {
      id: 'anger-pause',
      kind: 'situation_response',
      status: 'published',
      title: 'FIXTURE-title',
      titleAr: null,
      know: 'FIXTURE-know',
      understand: 'FIXTURE-understand',
      live: 'FIXTURE-live',
      context: null,
      applicability: 'FIXTURE-applicability',
      conditions: null,
      scholarlyNotes: null,
      bandCodes: ['morning'],
      situationCodes: ['anger'],
      traitCodes: ['self-control'],
      eventSlugs: ['hijrah-to-madinah'],
      practiceIds: ['pause'],
      evidenceIds: ['ev-1'],
      versionNumber: 1,
    },
  ],
  practices: [
    {
      id: 'pause',
      itemId: 'anger-pause',
      title: 'FIXTURE-practice',
      steps: ['FIXTURE-step'],
      practiceLevel: 'adab',
      levelSourceLabel: null,
      conditions: null,
      durationHint: 'FIXTURE-duration',
      effort: 'low',
      isProductRecommendation: false,
      derivationNote: null,
    },
  ],
  evidence: [
    {
      id: 'ev-1',
      itemId: 'anger-pause',
      level: 'l2_sahih_hadith',
      kind: 'narration',
      quoteAr: 'FIXTURE-ar',
      quoteEn: 'FIXTURE-en',
      sourceWork: 'FIXTURE-work',
      bookChapter: null,
      referenceNumber: 'FIXTURE-ref',
      grade: 'FIXTURE-grade',
      gradeSource: 'FIXTURE-source',
      confirmedBy: 'FIXTURE-reviewer',
      attributionText: null,
    },
  ],
};

const fixtures = [
  [
    'period',
    periodSchema,
    {
      code: 'early-makkah',
      name: 'Early Makkah',
      description: null,
      hijriStart: null,
      hijriEnd: null,
      orderIndex: 1,
    },
  ],
  [
    'timeBand',
    timeBandSchema,
    {
      position: 'pre_fajr',
      label: 'Before Fajr',
      labelAr: null,
      startsAt: 'fajr',
      endsAt: 'sunrise',
      priority: 1,
    },
  ],
  ['timeBandEnabled', timeBandEnabledSchema, { bandId: U1, enabled: true }],
  [
    'situation',
    situationSchema,
    {
      code: 'anger',
      label: 'Anger',
      labelAr: null,
      family: 'emotion',
      description: null,
      sort: 1,
      v1: true,
    },
  ],
  [
    'characterTrait',
    characterTraitSchema,
    { code: 'self-control', label: 'Self-control', labelAr: null, description: null },
  ],
  [
    'event',
    eventSchema,
    {
      slug: 'hijrah-to-madinah',
      title: 'FIXTURE-event',
      periodId: U1,
      orderIndex: 7,
      hijriYear: null,
      hijriMonth: null,
      hijriDay: null,
      gregorianDate: null,
      dateConfidence: 'disputed',
      locationName: null,
      context: 'FIXTURE-context',
      significance: 'FIXTURE-significance',
    },
  ],
  [
    'licence',
    licenceSchema,
    {
      code: 'lic-quran',
      sourceWork: 'FIXTURE-work',
      holder: 'FIXTURE-holder',
      licenceStatus: 'unverified',
      termsUrl: null,
      attributionText: null,
      redistributionAllowed: false,
      notes: null,
    },
  ],
  [
    'gradeSource',
    gradeSourceSchema,
    {
      code: 'al-albani',
      name: 'FIXTURE-name',
      work: 'FIXTURE-work',
      edition: null,
      permittedAuthority: false,
      notes: null,
    },
  ],
  [
    'quranReference',
    quranReferenceSchema,
    {
      slug: '2-283',
      surahNumber: 2,
      ayahNumber: 283,
      ayahLabel: 'Al-Baqarah 2:283',
      textAra: 'FIXTURE-ar',
      translationText: null,
      translationId: null,
      licenceId: U1,
    },
  ],
  [
    'hadithCollection',
    hadithCollectionSchema,
    {
      code: 'bukhari',
      name: 'Sahih al-Bukhari',
      author: 'FIXTURE-author',
      numberingEdition: 'Baqi',
      licenceId: U1,
      levelCeiling: 'l2_sahih_hadith',
    },
  ],
  [
    'narration',
    narrationSchema,
    {
      slug: 'bukhari-6018',
      collectionId: U1,
      bookNumber: 78,
      bookLabel: 'FIXTURE-book',
      hadithNumber: 6018,
      textAra: 'FIXTURE-ar',
      textTranslit: null,
      textEng: 'FIXTURE-en',
      chainSummary: null,
      narratorCompanion: null,
      grade: 'sahih',
      gradeSourceId: U2,
      gradeNotes: null,
      scholarsDiffer: false,
      sourceUrl: null,
    },
  ],
  [
    'seerahReport',
    seerahReportSchema,
    {
      slug: 'ibn-hisham-1',
      sourceWork: 'FIXTURE-work',
      author: 'FIXTURE-author',
      volume: null,
      bookSection: null,
      pageOrYear: null,
      reference: 'FIXTURE-ref',
      textEng: 'FIXTURE-en',
      textAra: null,
      licenceId: U1,
    },
  ],
  [
    'evidenceLink',
    evidenceLinkSchema,
    {
      contentItemId: U1,
      versionId: U2,
      level: 'l2_sahih_hadith',
      kind: 'narration',
      quranReferenceId: null,
      narrationId: U3,
      seerahReportId: null,
      sourceWork: 'FIXTURE-work',
      bookChapter: null,
      referenceNumber: 'FIXTURE-ref',
      grade: 'sahih',
      gradeSourceId: U4,
      confirmedBy: 'FIXTURE-reviewer',
      quoteSnapshot: 'FIXTURE-quote',
    },
  ],
  [
    'contentItem',
    contentItemSchema,
    { slug: 'anger-pause', kind: 'situation_response', currentVersionId: null },
  ],
  [
    'contentItemVersion',
    contentItemVersionSchema,
    {
      contentItemId: U1,
      versionNumber: 1,
      status: 'draft',
      title: 'FIXTURE-title',
      titleAr: null,
      knowMd: 'FIXTURE-know',
      understandMd: 'FIXTURE-understand',
      liveMd: 'FIXTURE-live',
      contextMd: null,
      applicability: null,
      conditions: null,
      scholarlyNotes: null,
      derivationNotes: null,
      isGenerated: false,
      sourceYamlPath: 'content/items/FIXTURE.yaml',
      contentHash: 'FIXTURE-hash',
      reviewedBy: null,
      reviewedAt: null,
      publishedAt: null,
      supersedesVersionId: null,
    },
  ],
  ['itemSituation', itemSituationSchema, { versionId: U1, situationId: U2, weight: 5 }],
  ['itemTimeBand', itemTimeBandSchema, { versionId: U1, timeBandId: U2 }],
  ['itemTrait', itemTraitSchema, { versionId: U1, characterTraitId: U2, weight: 5 }],
  ['itemEvent', itemEventSchema, { versionId: U1, eventId: U2 }],
  [
    'practice',
    practiceSchema,
    {
      versionId: U1,
      slug: 'pause-before-responding',
      title: 'FIXTURE-practice',
      practiceLevel: 'adab',
      levelSourceId: U2,
      school: null,
      conditions: null,
      durationHint: null,
      effort: 'low',
      isProductRecommendation: false,
      derivationNote: null,
      orderIndex: 1,
    },
  ],
  ['practiceStep', practiceStepSchema, { practiceId: U1, orderIndex: 1, text: 'FIXTURE-step' }],
  ['practiceEvidenceLink', practiceEvidenceLinkSchema, { practiceId: U1, evidenceLinkId: U2 }],
  [
    'reviewRecord',
    reviewRecordSchema,
    {
      versionId: U1,
      stage: 'final_signoff',
      decision: 'approved',
      reviewer: 'FIXTURE-reviewer',
      reviewerRole: 'lead',
      notes: null,
    },
  ],
  [
    'errataEntry',
    errataEntrySchema,
    {
      contentItemSlug: 'anger-pause',
      versionNumber: 1,
      action: 'corrected',
      reason: 'FIXTURE-reason',
      note: 'FIXTURE-note',
      fixedInVersionNumber: null,
    },
  ],
  [
    'release',
    releaseSchema,
    {
      bundleVersion: '2027-01-01-1',
      schemaVersion: 1,
      contentHash: 'sha256:FIXTURE',
      url: 'https://FIXTURE.example/bundle',
      sizeBytes: 1000,
      itemCount: 46,
      evidenceLinkCount: 46,
      notes: null,
      status: 'ready',
      minSupportedBundleVersion: null,
    },
  ],
  ['releaseErrata', releaseErrataSchema, { releaseId: U1, errataId: U2 }],
  [
    'contextVector',
    contextVectorSchema,
    {
      timeBand: 'morning',
      hijriDate: '20 Jumada I 1448',
      weekday: 'Saturday',
      activeBandPriority: 3,
    },
  ],
  ['bundle', bundleSchema, validFixture],
] as const;

describe('06_Plan 1.11 zod schemas', () => {
  it.each(fixtures)('%s accepts its valid fixture', (_name, schema, fixture) => {
    expect(schema.safeParse(fixture).success).toBe(true);
  });

  it.each(fixtures)('%s rejects an extra unknown key', (_name, schema, fixture) => {
    const res = schema.safeParse({ ...(fixture as object), typoKey: true });
    expect(res.success).toBe(false);
  });

  it('rejects a level 1–4 evidence link with no grade source', () => {
    const valid = fixtures.find(([name]) => name === 'evidenceLink')![2] as object;
    const res = evidenceLinkSchema.safeParse({ ...valid, gradeSourceId: null });
    expect(res.success).toBe(false);
    expect(JSON.stringify(res.error?.issues)).toContain('gradeSourceId');
  });

  it('rejects a narration evidence link that also carries a quran reference', () => {
    const valid = fixtures.find(([name]) => name === 'evidenceLink')![2] as object;
    const res = evidenceLinkSchema.safeParse({ ...valid, quranReferenceId: U5 });
    expect(res.success).toBe(false);
  });

  it('rejects practice_level "sunnah" (the invalid abbreviation)', () => {
    const valid = fixtures.find(([name]) => name === 'practice')![2] as object;
    const res = practiceSchema.safeParse({ ...valid, practiceLevel: 'sunnah' });
    expect(res.success).toBe(false);
  });

  it('rejects a fard practice with no level source', () => {
    const valid = fixtures.find(([name]) => name === 'practice')![2] as object;
    const res = practiceSchema.safeParse({ ...valid, practiceLevel: 'fard', levelSourceId: null });
    expect(res.success).toBe(false);
  });

  it('rejects contextual practice with no conditions and a recommendation with no derivation note', () => {
    const valid = fixtures.find(([name]) => name === 'practice')![2] as object;
    expect(
      practiceSchema.safeParse({ ...valid, practiceLevel: 'contextual', conditions: null }).success,
    ).toBe(false);
    expect(
      practiceSchema.safeParse({
        ...valid,
        isProductRecommendation: true,
        derivationNote: null,
      }).success,
    ).toBe(false);
  });

  it('rejects scholarsDiffer without grade notes', () => {
    const valid = fixtures.find(([name]) => name === 'narration')![2] as object;
    expect(
      narrationSchema.safeParse({ ...valid, scholarsDiffer: true, gradeNotes: null }).success,
    ).toBe(false);
  });

  it('rejects a generated version with a publishable status', () => {
    const valid = fixtures.find(([name]) => name === 'contentItemVersion')![2] as object;
    expect(
      contentItemVersionSchema.safeParse({
        ...valid,
        isGenerated: true,
        status: 'published',
        reviewedBy: 'FIXTURE-reviewer',
        reviewedAt: TS,
      }).success,
    ).toBe(false);
  });

  it('rejects an approved version with no reviewer', () => {
    const valid = fixtures.find(([name]) => name === 'contentItemVersion')![2] as object;
    expect(
      contentItemVersionSchema.safeParse({ ...valid, status: 'approved', reviewedBy: null })
        .success,
    ).toBe(false);
  });

  it('rejects an "exact" event with no date', () => {
    const valid = fixtures.find(([name]) => name === 'event')![2] as object;
    expect(eventSchema.safeParse({ ...valid, dateConfidence: 'exact' }).success).toBe(false);
  });

  it('rejects redistribution allowed on an unverified licence', () => {
    const valid = fixtures.find(([name]) => name === 'licence')![2] as object;
    expect(licenceSchema.safeParse({ ...valid, redistributionAllowed: true }).success).toBe(false);
  });

  it('rejects a bundle with an unknown schemaVersion or an unknown key', () => {
    expect(bundleSchema.safeParse({ ...validFixture, schemaVersion: 2 }).success).toBe(false);
    expect(bundleSchema.safeParse({ ...validFixture, extra: true }).success).toBe(false);
    const item = validFixture.items[0]!;
    expect(
      bundleSchema.safeParse({
        ...validFixture,
        items: [{ ...item, typoField: 'x' }],
      }).success,
    ).toBe(false);
  });
});
