import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { migratedDb } from './helpers';

// 06_Plan 1.7 — 05_Schema §A.6 practice tables, proven by inserts on pglite.
// All text is FIXTURE- placeholder; no real religious content.

let seq = 0;

async function freshVersion(db: PGlite): Promise<string> {
  const item = await db.query<{ id: string }>(
    `insert into content_item (slug, kind) values ($1, 'situation_response') returning id`,
    [`FIXTURE-item-${++seq}`],
  );
  const version = await db.query<{ id: string }>(
    `insert into content_item_version
       (content_item_id, version_number, title, know_md, understand_md, live_md, source_yaml_path, content_hash)
     values ($1, 1, 'FIXTURE-title', 'FIXTURE-know', 'FIXTURE-understand', 'FIXTURE-live',
             'content/items/FIXTURE.yaml', 'FIXTURE-hash')
     returning id`,
    [item.rows[0]!.id],
  );
  return version.rows[0]!.id;
}

async function newGradeSource(db: PGlite): Promise<string> {
  const res = await db.query<{ id: string }>(
    `insert into grade_source (code, name, work) values ($1, 'FIXTURE-name', 'FIXTURE-work') returning id`,
    [`FIXTURE-gs-${++seq}`],
  );
  return res.rows[0]!.id;
}

async function newPractice(
  db: PGlite,
  versionId: string,
  opts: {
    practiceLevel?: string;
    levelSourceId?: string | null;
    conditions?: string | null;
    isProductRecommendation?: boolean;
    derivationNote?: string | null;
    orderIndex?: number;
  } = {},
): Promise<string> {
  const res = await db.query<{ id: string }>(
    `insert into practice
       (version_id, slug, title, practice_level, level_source_id, conditions,
        is_product_recommendation, derivation_note, order_index)
     values ($1, $2, 'FIXTURE-practice', $3, $4, $5, $6, $7, $8)
     returning id`,
    [
      versionId,
      `FIXTURE-practice-${++seq}`,
      opts.practiceLevel ?? 'sunnah_muakkadah',
      opts.levelSourceId === undefined ? null : opts.levelSourceId,
      opts.conditions ?? null,
      opts.isProductRecommendation ?? false,
      opts.derivationNote ?? null,
      opts.orderIndex ?? 1,
    ],
  );
  return res.rows[0]!.id;
}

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
    const versionId = await freshVersion(db);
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

  it("rejects practice_level 'contextual' with null conditions (§8 rule 3)", async () => {
    const versionId = await freshVersion(db);
    await expect(
      newPractice(db, versionId, { practiceLevel: 'contextual', conditions: null }),
    ).rejects.toThrow(/check constraint/);
    await expect(
      newPractice(db, versionId, { practiceLevel: 'contextual', conditions: '' }),
    ).rejects.toThrow(/check constraint/);
  });

  it("rejects practice_level 'contextual' with non-empty conditions and accepts it", async () => {
    const versionId = await freshVersion(db);
    const id = await newPractice(db, versionId, {
      practiceLevel: 'contextual',
      conditions: 'FIXTURE-conditions',
    });
    expect(typeof id).toBe('string');
  });

  it("rejects 'fard' with null level_source_id (§8 rule 2)", async () => {
    const versionId = await freshVersion(db);
    await expect(
      newPractice(db, versionId, { practiceLevel: 'fard', levelSourceId: null }),
    ).rejects.toThrow(/check constraint/);
  });

  it("accepts 'historical_only' with null level_source_id", async () => {
    const versionId = await freshVersion(db);
    const id = await newPractice(db, versionId, {
      practiceLevel: 'historical_only',
      levelSourceId: null,
    });
    expect(typeof id).toBe('string');
  });

  it('rejects is_product_recommendation with null or empty derivation_note', async () => {
    const versionId = await freshVersion(db);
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
    const versionId = await freshVersion(db);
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
    const versionId = await freshVersion(db);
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
    const versionId = await freshVersion(db);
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
