import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { freshVersion, migratedDb, newGradeSource, newPractice } from './helpers';

// 06_Plan 1.7 — 05_Schema §A.6 practice tables, proven by inserts on pglite.
// All text is FIXTURE- placeholder; no real religious content.

describe('05_Schema §A.6 practice tables', () => {
  let db: PGlite;
  let gradeSourceId: string;

  beforeAll(async () => {
    db = await migratedDb();
    gradeSourceId = await newGradeSource(db);
  });

  afterAll(async () => {
    await db.close();
  });

  it('accepts a historical_only practice and its steps', async () => {
    const { versionId } = await freshVersion(db);
    const practiceId = await newPractice(db, versionId, {
      practiceLevel: 'historical_only',
      levelSourceId: gradeSourceId,
    });
    await db.query(
      `insert into practice_step (practice_id, order_index, text) values ($1, 1, 'FIXTURE-step')`,
      [practiceId],
    );
    const n = await db.query<{ n: number }>(
      `select count(*)::int as n from practice_step where practice_id = $1`,
      [practiceId],
    );
    expect(n.rows[0]!.n).toBe(1);
  });

  it("rejects practice_level 'contextual' with null or empty conditions (§8 rule 3)", async () => {
    const { versionId } = await freshVersion(db);
    await expect(
      newPractice(db, versionId, { practiceLevel: 'contextual', conditions: null }),
    ).rejects.toThrow(/check constraint/);
    await expect(
      newPractice(db, versionId, { practiceLevel: 'contextual', conditions: '' }),
    ).rejects.toThrow(/check constraint/);
  });

  it("accepts practice_level 'contextual' with non-empty conditions", async () => {
    const { versionId } = await freshVersion(db);
    const id = await newPractice(db, versionId, {
      practiceLevel: 'contextual',
      conditions: 'FIXTURE-conditions',
    });
    expect(typeof id).toBe('string');
  });

  it("rejects 'fard' with null level_source_id (§8 rule 2)", async () => {
    const { versionId } = await freshVersion(db);
    await expect(
      newPractice(db, versionId, { practiceLevel: 'fard', levelSourceId: null }),
    ).rejects.toThrow(/check constraint/);
  });

  it("accepts 'historical_only' with null level_source_id", async () => {
    const { versionId } = await freshVersion(db);
    const id = await newPractice(db, versionId, {
      practiceLevel: 'historical_only',
      levelSourceId: null,
    });
    expect(typeof id).toBe('string');
  });

  it('rejects is_product_recommendation with null or empty derivation_note', async () => {
    const { versionId } = await freshVersion(db);
    await expect(
      newPractice(db, versionId, {
        practiceLevel: 'historical_only',
        isProductRecommendation: true,
        derivationNote: null,
      }),
    ).rejects.toThrow(/check constraint/);
    await expect(
      newPractice(db, versionId, {
        practiceLevel: 'historical_only',
        isProductRecommendation: true,
        derivationNote: '',
      }),
    ).rejects.toThrow(/check constraint/);
  });

  it('rejects two practice_step rows with the same order_index', async () => {
    const { versionId } = await freshVersion(db);
    const practiceId = await newPractice(db, versionId, {
      practiceLevel: 'historical_only',
      levelSourceId: gradeSourceId,
    });
    await db.query(
      `insert into practice_step (practice_id, order_index, text) values ($1, 1, 'FIXTURE-step')`,
      [practiceId],
    );
    await expect(
      db.query(
        `insert into practice_step (practice_id, order_index, text) values ($1, 1, 'FIXTURE-step')`,
        [practiceId],
      ),
    ).rejects.toThrow(/unique|duplicate/);
  });

  it('rejects practice_step order_index 0 and an unknown effort value', async () => {
    const { versionId } = await freshVersion(db);
    const practiceId = await newPractice(db, versionId, {
      practiceLevel: 'historical_only',
      levelSourceId: gradeSourceId,
    });
    await expect(
      db.query(
        `insert into practice_step (practice_id, order_index, text) values ($1, 0, 'FIXTURE-step')`,
        [practiceId],
      ),
    ).rejects.toThrow(/check constraint/);
    await expect(
      db.query(`update practice set effort = 'FIXTURE-effort' where id = $1`, [practiceId]),
    ).rejects.toThrow(/check constraint/);
  });

  it('rejects two practices with the same order_index on one version', async () => {
    const { versionId } = await freshVersion(db);
    await newPractice(db, versionId, {
      practiceLevel: 'historical_only',
      levelSourceId: gradeSourceId,
      orderIndex: 1,
    });
    await expect(
      newPractice(db, versionId, {
        practiceLevel: 'historical_only',
        levelSourceId: gradeSourceId,
        orderIndex: 1,
      }),
    ).rejects.toThrow(/unique|duplicate/);
  });
});
