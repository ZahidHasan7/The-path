import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { migratedDb } from './helpers';

// 06_Plan 1.5 — 05_Schema §A.6 evidence_link, proven by inserts on pglite.
// All text is FIXTURE- placeholder; no real religious content.

let seq = 0;
const uniq = (prefix: string) => `${prefix}-${++seq}`;

interface Refs {
  licenceId: string;
  gradeSourceId: string;
  narrationId: string;
  quranReferenceId: string;
  seerahReportId: string;
}

async function newRefs(db: PGlite): Promise<Refs> {
  const licence = await db.query<{ id: string }>(
    `insert into licence (code, source_work, holder, licence_status)
     values ($1, 'FIXTURE-work', 'FIXTURE-holder', 'unverified') returning id`,
    [uniq('FIXTURE-lic')],
  );
  const licenceId = licence.rows[0]!.id;

  const grade = await db.query<{ id: string }>(
    `insert into grade_source (code, name, work) values ($1, 'FIXTURE-name', 'FIXTURE-work') returning id`,
    [uniq('FIXTURE-gs')],
  );
  const gradeSourceId = grade.rows[0]!.id;

  const collection = await db.query<{ id: string }>(
    `insert into hadith_collection (code, name, author, numbering_edition, licence_id, level_ceiling)
     values ($1, 'FIXTURE-collection', 'FIXTURE-author', 'FIXTURE-edition', $2, 'l3_graded_hadith') returning id`,
    [uniq('FIXTURE-coll'), licenceId],
  );
  const narration = await db.query<{ id: string }>(
    `insert into narration (slug, collection_id, hadith_number, text_ara, text_eng, grade, grade_source_id)
     values ($1, $2, $3, 'FIXTURE-ara', 'FIXTURE-eng', 'FIXTURE-grade', $4) returning id`,
    [uniq('FIXTURE-narr'), collection.rows[0]!.id, ++seq, gradeSourceId],
  );
  const quran = await db.query<{ id: string }>(
    `insert into quran_reference (slug, surah_number, ayah_number, ayah_label, text_ara, licence_id)
     values ($1, 2, 283, 'FIXTURE-label', 'FIXTURE-ara', $2) returning id`,
    [uniq('FIXTURE-q'), licenceId],
  );
  const seerah = await db.query<{ id: string }>(
    `insert into seerah_report (slug, source_work, author, reference, text_eng, licence_id)
     values ($1, 'FIXTURE-work', 'FIXTURE-author', 'FIXTURE-ref', 'FIXTURE-eng', $2) returning id`,
    [uniq('FIXTURE-s'), licenceId],
  );

  return {
    licenceId,
    gradeSourceId,
    narrationId: narration.rows[0]!.id,
    quranReferenceId: quran.rows[0]!.id,
    seerahReportId: seerah.rows[0]!.id,
  };
}

async function freshVersion(db: PGlite): Promise<{ itemId: string; versionId: string }> {
  const item = await db.query<{ id: string }>(
    `insert into content_item (slug, kind) values ($1, 'situation_response') returning id`,
    [uniq('FIXTURE-item')],
  );
  const itemId = item.rows[0]!.id;
  const version = await db.query<{ id: string }>(
    `insert into content_item_version
       (content_item_id, version_number, title, know_md, understand_md, live_md, source_yaml_path, content_hash)
     values ($1, 1, 'FIXTURE-title', 'FIXTURE-know', 'FIXTURE-understand', 'FIXTURE-live',
             'content/items/FIXTURE.yaml', 'FIXTURE-hash')
     returning id`,
    [itemId],
  );
  return { itemId, versionId: version.rows[0]!.id };
}

interface LinkOverrides {
  level?: string;
  kind?: string;
  quranReferenceId?: string | null;
  narrationId?: string | null;
  seerahReportId?: string | null;
  grade?: string | null;
  gradeSourceId?: string | null;
  quoteSnapshot?: string | null;
}

async function newLink(
  db: PGlite,
  itemId: string,
  versionId: string,
  refs: Refs,
  overrides: LinkOverrides = {},
): Promise<string> {
  const kind = overrides.kind ?? 'narration';
  const res = await db.query<{ id: string }>(
    `insert into evidence_link
       (content_item_id, version_id, level, kind, quran_reference_id, narration_id,
        seerah_report_id, source_work, reference_number, grade, grade_source_id,
        confirmed_by, quote_snapshot)
     values ($1, $2, $3, $4, $5, $6, $7, 'FIXTURE-work', 'FIXTURE-ref', $8, $9, 'FIXTURE-reviewer', $10)
     returning id`,
    [
      itemId,
      versionId,
      overrides.level ?? 'l2_sahih_hadith',
      kind,
      overrides.quranReferenceId ?? null,
      overrides.narrationId === undefined ? refs.narrationId : overrides.narrationId,
      overrides.seerahReportId ?? null,
      overrides.grade === undefined ? 'FIXTURE-grade' : overrides.grade,
      overrides.gradeSourceId === undefined ? refs.gradeSourceId : overrides.gradeSourceId,
      overrides.quoteSnapshot === undefined ? 'FIXTURE-quote' : overrides.quoteSnapshot,
    ],
  );
  return res.rows[0]!.id;
}

describe('05_Schema §A.6 evidence_link', () => {
  let db: PGlite;
  let refs: Refs;

  beforeAll(async () => {
    db = await migratedDb();
    refs = await newRefs(db);
  });

  afterAll(async () => {
    await db.close();
  });

  it('accepts a valid narration link and a valid quran link', async () => {
    const { itemId, versionId } = await freshVersion(db);
    const linkId = await newLink(db, itemId, versionId, refs);
    expect(typeof linkId).toBe('string');

    const quranLink = await newLink(db, itemId, versionId, refs, {
      kind: 'quran',
      narrationId: null,
      quranReferenceId: refs.quranReferenceId,
    });
    expect(typeof quranLink).toBe('string');
  });

  it('rejects a link with narration_id AND quran_reference_id', async () => {
    const { itemId, versionId } = await freshVersion(db);
    await expect(
      newLink(db, itemId, versionId, refs, {
        kind: 'narration',
        narrationId: refs.narrationId,
        quranReferenceId: refs.quranReferenceId,
      }),
    ).rejects.toThrow(/check constraint/);
  });

  it("rejects a link with kind 'narration' and null narration_id", async () => {
    const { itemId, versionId } = await freshVersion(db);
    await expect(
      newLink(db, itemId, versionId, refs, { kind: 'narration', narrationId: null }),
    ).rejects.toThrow(/check constraint/);
  });

  it("rejects a link with kind 'quran' and null quran_reference_id", async () => {
    const { itemId, versionId } = await freshVersion(db);
    await expect(
      newLink(db, itemId, versionId, refs, { kind: 'quran', narrationId: null }),
    ).rejects.toThrow(/check constraint/);
  });

  it("rejects a level 'l2_sahih_hadith' link with null grade_source_id (§6 invariant 1)", async () => {
    const { itemId, versionId } = await freshVersion(db);
    await expect(newLink(db, itemId, versionId, refs, { gradeSourceId: null })).rejects.toThrow(
      /check constraint/,
    );
  });

  it('accepts a level l6_product link without grade or grade_source', async () => {
    const { itemId, versionId } = await freshVersion(db);
    const id = await newLink(db, itemId, versionId, refs, {
      level: 'l6_product',
      grade: null,
      gradeSourceId: null,
    });
    expect(typeof id).toBe('string');
  });

  it('rejects a null quote_snapshot', async () => {
    const { itemId, versionId } = await freshVersion(db);
    await expect(newLink(db, itemId, versionId, refs, { quoteSnapshot: null })).rejects.toThrow(
      /not-null|null value/,
    );
  });

  it('rejects the same source twice on one version', async () => {
    const { itemId, versionId } = await freshVersion(db);
    await newLink(db, itemId, versionId, refs);
    await expect(newLink(db, itemId, versionId, refs)).rejects.toThrow(/unique|duplicate/);
  });
});
