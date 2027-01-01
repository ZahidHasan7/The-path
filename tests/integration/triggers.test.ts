import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { migratedDb } from './helpers';

// 06_Plan 1.9 — 05_Schema §A.7 C2, C3, C4 and the four A.7.3 cases.
// All text is FIXTURE- placeholder; no real religious content.

type Db = Pick<PGlite, 'query'>;

let seq = 0;
const uniq = (prefix: string) => `${prefix}-${++seq}`;

const migrationsDir = fileURLToPath(new URL('../../packages/db/migrations', import.meta.url));

interface Refs {
  gradeSourceId: string;
  narrationId: string;
}

async function newRefs(db: Db): Promise<Refs> {
  const licence = await db.query<{ id: string }>(
    `insert into licence (code, source_work, holder, licence_status)
     values ($1, 'FIXTURE-work', 'FIXTURE-holder', 'unverified') returning id`,
    [uniq('FIXTURE-lic')],
  );
  const grade = await db.query<{ id: string }>(
    `insert into grade_source (code, name, work) values ($1, 'FIXTURE-name', 'FIXTURE-work') returning id`,
    [uniq('FIXTURE-gs')],
  );
  const gradeSourceId = grade.rows[0]!.id;
  const collection = await db.query<{ id: string }>(
    `insert into hadith_collection (code, name, author, numbering_edition, licence_id, level_ceiling)
     values ($1, 'FIXTURE-collection', 'FIXTURE-author', 'FIXTURE-edition', $2, 'l3_graded_hadith') returning id`,
    [uniq('FIXTURE-coll'), licence.rows[0]!.id],
  );
  const narration = await db.query<{ id: string }>(
    `insert into narration (slug, collection_id, hadith_number, text_ara, text_eng, grade, grade_source_id)
     values ($1, $2, $3, 'FIXTURE-ara', 'FIXTURE-eng', 'FIXTURE-grade', $4) returning id`,
    [uniq('FIXTURE-narr'), collection.rows[0]!.id, ++seq, gradeSourceId],
  );
  return { gradeSourceId, narrationId: narration.rows[0]!.id };
}

async function newItem(db: Db): Promise<string> {
  const res = await db.query<{ id: string }>(
    `insert into content_item (slug, kind) values ($1, 'situation_response') returning id`,
    [uniq('FIXTURE-item')],
  );
  return res.rows[0]!.id;
}

async function newDraftVersion(db: Db, itemId: string): Promise<string> {
  const res = await db.query<{ id: string }>(
    `insert into content_item_version
       (content_item_id, version_number, title, know_md, understand_md, live_md, source_yaml_path, content_hash)
     values ($1, 1, 'FIXTURE-title', 'FIXTURE-know', 'FIXTURE-understand', 'FIXTURE-live',
             'content/items/FIXTURE.yaml', 'FIXTURE-hash')
     returning id`,
    [itemId],
  );
  return res.rows[0]!.id;
}

async function newLink(db: Db, itemId: string, versionId: string, refs: Refs): Promise<string> {
  const res = await db.query<{ id: string }>(
    `insert into evidence_link
       (content_item_id, version_id, level, kind, narration_id, source_work, reference_number,
        grade, grade_source_id, confirmed_by, quote_snapshot)
     values ($1, $2, 'l2_sahih_hadith', 'narration', $3, 'FIXTURE-work', 'FIXTURE-ref',
             'FIXTURE-grade', $4, 'FIXTURE-reviewer', 'FIXTURE-quote')
     returning id`,
    [itemId, versionId, refs.narrationId, refs.gradeSourceId],
  );
  return res.rows[0]!.id;
}

async function newPractice(
  db: Db,
  versionId: string,
  opts: { practiceLevel?: string; levelSourceId?: string | null; orderIndex?: number } = {},
): Promise<string> {
  const res = await db.query<{ id: string }>(
    `insert into practice (version_id, slug, title, practice_level, level_source_id, order_index)
     values ($1, $2, 'FIXTURE-practice', $3, $4, $5) returning id`,
    [
      versionId,
      uniq('FIXTURE-practice'),
      opts.practiceLevel ?? 'sunnah_muakkadah',
      opts.levelSourceId ?? null,
      opts.orderIndex ?? 1,
    ],
  );
  return res.rows[0]!.id;
}

describe('05_Schema §A.7 constraint triggers', () => {
  let db: PGlite;
  let refs: Refs;

  beforeAll(async () => {
    db = await migratedDb();
    refs = await newRefs(db);
  });

  afterAll(async () => {
    await db.close();
  });

  it('A.7.3 case 1: version → evidence_link → practice with the link → COMMIT succeeds', async () => {
    let versionId = '';
    await db.transaction(async (tx) => {
      const itemId = await newItem(tx);
      versionId = await newDraftVersion(tx, itemId);
      const linkId = await newLink(tx, itemId, versionId, refs);
      const practiceId = await newPractice(tx, versionId, {
        practiceLevel: 'sunnah_muakkadah',
        levelSourceId: refs.gradeSourceId,
      });
      await tx.query(
        `insert into practice_evidence_link (practice_id, evidence_link_id) values ($1, $2)`,
        [practiceId, linkId],
      );
    });
    const row = await db.query<{ id: string }>(
      `select id from content_item_version where id = $1`,
      [versionId],
    );
    expect(row.rows.length).toBe(1);
    const link = await db.query<{ n: number }>(
      `select count(*)::int as n from practice_evidence_link where practice_id in
         (select id from practice where version_id = $1)`,
      [versionId],
    );
    expect(link.rows[0]!.n).toBe(1);
  });

  it('A.7.3 case 2: version → practice with no link → COMMIT fails and the version row is gone', async () => {
    const itemId = await newItem(db);
    let versionId = '';
    await expect(
      db.transaction(async (tx) => {
        versionId = await newDraftVersion(tx, itemId);
        await newPractice(tx, versionId, {
          practiceLevel: 'sunnah_muakkadah',
          levelSourceId: refs.gradeSourceId,
        });
      }),
    ).rejects.toThrow(/has no Level 1–4 evidence/);
    expect(versionId).not.toBe('');
    const gone = await db.query<{ id: string }>(
      `select id from content_item_version where id = $1`,
      [versionId],
    );
    expect(gone.rows.length).toBe(0);
  });

  it('A.7.3 case 3: UPDATE of a published version fails at the statement', async () => {
    const itemId = await newItem(db);
    const versionId = await newDraftVersion(db, itemId);
    await db.query(
      `insert into review_record (version_id, stage, decision, reviewer)
       values ($1, 'final_signoff', 'approved', 'FIXTURE-reviewer')`,
      [versionId],
    );
    await db.query(
      `update content_item_version
       set status = 'published', reviewed_by = 'FIXTURE-reviewer', reviewed_at = '2027-01-01T00:00:00Z'
       where id = $1`,
      [versionId],
    );
    await expect(
      db.query(`update content_item_version set title = 'FIXTURE-title-2' where id = $1`, [
        versionId,
      ]),
    ).rejects.toThrow(/immutable/);
    await expect(
      db.query(`delete from content_item_version where id = $1`, [versionId]),
    ).rejects.toThrow(/immutable/);
  });

  it('A.7.3 case 4: publish without an approved final_signoff fails at COMMIT', async () => {
    const itemId = await newItem(db);
    let versionId = '';
    await expect(
      db.transaction(async (tx) => {
        versionId = await newDraftVersion(tx, itemId);
        await tx.query(
          `update content_item_version
           set status = 'published', reviewed_by = 'FIXTURE-reviewer', reviewed_at = '2027-01-01T00:00:00Z'
           where id = $1`,
          [versionId],
        );
      }),
    ).rejects.toThrow(/cannot be published without an approved final_signoff/);
    const gone = await db.query<{ id: string }>(
      `select id from content_item_version where id = $1`,
      [versionId],
    );
    expect(gone.rows.length).toBe(0);
  });

  it('A.7.3 case 4b: a rejected final_signoff does not satisfy C2', async () => {
    const itemId = await newItem(db);
    await expect(
      db.transaction(async (tx) => {
        const versionId = await newDraftVersion(tx, itemId);
        await tx.query(
          `insert into review_record (version_id, stage, decision, reviewer)
           values ($1, 'final_signoff', 'rejected', 'FIXTURE-reviewer')`,
          [versionId],
        );
        await tx.query(
          `update content_item_version
           set status = 'published', reviewed_by = 'FIXTURE-reviewer', reviewed_at = '2027-01-01T00:00:00Z'
           where id = $1`,
          [versionId],
        );
      }),
    ).rejects.toThrow(/cannot be published without an approved final_signoff/);
  });

  it('installs no plain CREATE TRIGGER for trg_assert_publishable or trg_assert_practice_evidence', async () => {
    const sql = await readFile(join(migrationsDir, '0009_triggers.sql'), 'utf8');
    expect(sql).not.toMatch(/CREATE\s+(?!CONSTRAINT\b)TRIGGER\s+trg_assert_publishable/);
    expect(sql).not.toMatch(/CREATE\s+(?!CONSTRAINT\b)TRIGGER\s+trg_assert_practice_evidence/);
    expect(sql.match(/CREATE CONSTRAINT TRIGGER/g)).toHaveLength(2);
  });
});
