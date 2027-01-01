import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { migratedDb } from './helpers';

// 06_Plan 1.4 — 05_Schema §A.5 and C1, proven by inserts on pglite.
// All text is FIXTURE- placeholder; no real religious content.

let seq = 0;

async function newItem(db: PGlite): Promise<string> {
  const res = await db.query<{ id: string }>(
    `insert into content_item (slug, kind) values ($1, 'situation_response') returning id`,
    [`FIXTURE-item-${++seq}`],
  );
  return res.rows[0]!.id;
}

async function newVersion(
  db: PGlite,
  itemId: string,
  opts: {
    versionNumber?: number;
    status?: string;
    isGenerated?: boolean;
    reviewedBy?: string | null;
    reviewedAt?: string | null;
  } = {},
): Promise<string> {
  const status = opts.status ?? 'draft';
  const reviewedBy = opts.reviewedBy === undefined ? 'FIXTURE-reviewer' : opts.reviewedBy;
  const reviewedAt = opts.reviewedAt === undefined ? '2027-01-01T00:00:00Z' : opts.reviewedAt;
  const res = await db.query<{ id: string }>(
    `insert into content_item_version
       (content_item_id, version_number, status, title, know_md, understand_md, live_md,
        is_generated, source_yaml_path, content_hash, reviewed_by, reviewed_at)
     values ($1, $2, $3, 'FIXTURE-title', 'FIXTURE-know', 'FIXTURE-understand', 'FIXTURE-live',
             $4, 'content/items/FIXTURE.yaml', 'FIXTURE-hash', $5, $6)
     returning id`,
    [itemId, opts.versionNumber ?? 1, status, opts.isGenerated ?? false, reviewedBy, reviewedAt],
  );
  return res.rows[0]!.id;
}

describe('05_Schema §A.5 items and versions', () => {
  let db: PGlite;

  beforeAll(async () => {
    db = await migratedDb();
  });

  afterAll(async () => {
    await db.close();
  });

  it('accepts an item with a version', async () => {
    const itemId = await newItem(db);
    const versionId = await newVersion(db, itemId);
    await db.query(`update content_item set current_version_id = $1 where id = $2`, [
      versionId,
      itemId,
    ]);
    const res = await db.query<{ n: number }>(
      `select count(*)::int as n from content_item_version where content_item_id = $1`,
      [itemId],
    );
    expect(res.rows[0]!.n).toBe(1);
  });

  it("rejects a second 'published' version for one item (C1)", async () => {
    const itemId = await newItem(db);
    await newVersion(db, itemId, { versionNumber: 1, status: 'published' });
    await expect(newVersion(db, itemId, { versionNumber: 2, status: 'published' })).rejects.toThrow(
      /unique|duplicate/,
    );
  });

  it("rejects is_generated = true with status 'published' (§6 invariant 3)", async () => {
    const itemId = await newItem(db);
    await expect(
      newVersion(db, itemId, { versionNumber: 1, status: 'published', isGenerated: true }),
    ).rejects.toThrow(/check constraint/);
    const draftId = await newVersion(db, itemId, { versionNumber: 2, isGenerated: true });
    expect(typeof draftId).toBe('string');
  });

  it("rejects a version with no reviewed_by but status 'approved'", async () => {
    const itemId = await newItem(db);
    await expect(
      newVersion(db, itemId, { versionNumber: 1, status: 'approved', reviewedBy: null }),
    ).rejects.toThrow(/check constraint/);
  });

  it.each([['published'], ['corrected'], ['retired']])(
    "rejects a version with status '%s' and null reviewed_at",
    async (status) => {
      const itemId = await newItem(db);
      await expect(
        newVersion(db, itemId, { versionNumber: 1, status, reviewedAt: null }),
      ).rejects.toThrow(/check constraint/);
    },
  );

  it('rejects version_number 0', async () => {
    const itemId = await newItem(db);
    await expect(newVersion(db, itemId, { versionNumber: 0 })).rejects.toThrow(/check constraint/);
  });

  it('rejects an unknown content_item.kind', async () => {
    await expect(
      db.query(`insert into content_item (slug, kind) values ($1, 'FIXTURE-kind')`, [
        `FIXTURE-item-${++seq}`,
      ]),
    ).rejects.toThrow(/check constraint/);
  });

  it('lets a published version be UPDATEd here (C3 lands in 1.9)', async () => {
    const itemId = await newItem(db);
    const versionId = await newVersion(db, itemId, { versionNumber: 1, status: 'published' });
    await expect(
      db.query(`update content_item_version set title = 'FIXTURE-title-2' where id = $1`, [
        versionId,
      ]),
    ).resolves.toBeDefined();
  });
});
