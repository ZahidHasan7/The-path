import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import {
  migratedDb,
  newItem,
  newLink,
  newPractice,
  newRefs,
  newVersion,
  type Refs,
} from './helpers';

// 06_Plan 1.9 — 05_Schema §A.7 C2, C3, C4 and the four A.7.3 cases.
// All text is FIXTURE- placeholder; no real religious content.

const migrationsDir = fileURLToPath(new URL('../../packages/db/migrations', import.meta.url));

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
      versionId = await newVersion(tx, itemId);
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
        versionId = await newVersion(tx, itemId);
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
    const versionId = await newVersion(db, itemId);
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
        versionId = await newVersion(tx, itemId);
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
        const versionId = await newVersion(tx, itemId);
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
