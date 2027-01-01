import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { freshVersion, migratedDb, newLink, newRefs, type Refs } from './helpers';

// 06_Plan 1.5 — 05_Schema §A.6 evidence_link, proven by inserts on pglite.
// All text is FIXTURE- placeholder; no real religious content.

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
