import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { migratedDb } from './helpers';

// 06_Plan 1.8 — 05_Schema §A.7 governance and §A.8 release, proven by inserts.
// All text is FIXTURE- placeholder; no real religious content.

let seq = 0;
const uniq = (prefix: string) => `${prefix}-${++seq}`;

async function freshVersion(db: PGlite): Promise<string> {
  const item = await db.query<{ id: string }>(
    `insert into content_item (slug, kind) values ($1, 'situation_response') returning id`,
    [uniq('FIXTURE-item')],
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

async function newReviewRecord(
  db: PGlite,
  versionId: string,
  opts: { stage?: string; reviewer?: string; reviewerRole?: string | null } = {},
): Promise<string> {
  const res = await db.query<{ id: string }>(
    `insert into review_record (version_id, stage, decision, reviewer, reviewer_role)
     values ($1, $2, 'approved', $3, $4) returning id`,
    [
      versionId,
      opts.stage ?? 'content_check',
      opts.reviewer ?? uniq('FIXTURE-reviewer'),
      opts.reviewerRole ?? 'reviewer',
    ],
  );
  return res.rows[0]!.id;
}

async function newRelease(
  db: PGlite,
  opts: { sizeBytes?: number; status?: string; bundleVersion?: string } = {},
): Promise<string> {
  const res = await db.query<{ id: string }>(
    `insert into release
       (bundle_version, schema_version, content_hash, url, size_bytes, item_count,
        evidence_link_count, status)
     values ($1, 1, 'FIXTURE-hash', 'https://example.invalid/bundle.json', $2, 1, 1, $3)
     returning id`,
    [opts.bundleVersion ?? uniq('FIXTURE-bundle'), opts.sizeBytes ?? 1024, opts.status ?? 'ready'],
  );
  return res.rows[0]!.id;
}

describe('05_Schema §A.7 governance and §A.8 release', () => {
  let db: PGlite;

  beforeAll(async () => {
    db = await migratedDb();
  });

  afterAll(async () => {
    await db.close();
  });

  it('accepts a review_record, an errata_entry and a release', async () => {
    const versionId = await freshVersion(db);
    const recordId = await newReviewRecord(db, versionId);
    expect(typeof recordId).toBe('string');

    const errata = await db.query<{ id: string }>(
      `insert into errata_entry (content_item_slug, version_number, action, reason, note)
       values ('FIXTURE-item', 1, 'corrected', 'FIXTURE-reason', 'FIXTURE-note') returning id`,
    );
    const releaseId = await newRelease(db);
    await db.query(`insert into release_errata (release_id, errata_id) values ($1, $2)`, [
      releaseId,
      errata.rows[0]!.id,
    ]);
    const n = await db.query<{ n: number }>(
      `select count(*)::int as n from release_errata where release_id = $1`,
      [releaseId],
    );
    expect(n.rows[0]!.n).toBe(1);
  });

  it('rejects two review_records with the same version, stage and reviewer', async () => {
    const versionId = await freshVersion(db);
    const reviewer = uniq('FIXTURE-reviewer');
    await newReviewRecord(db, versionId, { reviewer });
    await expect(newReviewRecord(db, versionId, { reviewer })).rejects.toThrow(/unique|duplicate/);
  });

  it('accepts a second review_record for a different stage or reviewer', async () => {
    const versionId = await freshVersion(db);
    const reviewer = uniq('FIXTURE-reviewer');
    await newReviewRecord(db, versionId, { reviewer, stage: 'content_check' });
    const id = await newReviewRecord(db, versionId, { reviewer, stage: 'evidence_check' });
    expect(typeof id).toBe('string');
  });

  it('rejects a review_record with an unknown reviewer_role', async () => {
    const versionId = await freshVersion(db);
    await expect(newReviewRecord(db, versionId, { reviewerRole: 'FIXTURE-role' })).rejects.toThrow(
      /check constraint/,
    );
  });

  it('rejects an errata row with a null note', async () => {
    await expect(
      db.query(
        `insert into errata_entry (content_item_slug, version_number, action, reason, note)
         values ($1, 1, 'retracted', 'FIXTURE-reason', null)`,
        [uniq('FIXTURE-item')],
      ),
    ).rejects.toThrow(/not-null|null value/);
  });

  it('rejects a duplicate errata_entry for the same slug, version and action', async () => {
    const slug = uniq('FIXTURE-item');
    await db.query(
      `insert into errata_entry (content_item_slug, version_number, action, reason, note)
       values ($1, 1, 'corrected', 'FIXTURE-reason', 'FIXTURE-note')`,
      [slug],
    );
    await expect(
      db.query(
        `insert into errata_entry (content_item_slug, version_number, action, reason, note)
         values ($1, 1, 'corrected', 'FIXTURE-reason', 'FIXTURE-note')`,
        [slug],
      ),
    ).rejects.toThrow(/unique|duplicate/);
  });

  it('rejects a release row with size_bytes > 26214400 (§39 25 MB)', async () => {
    await expect(newRelease(db, { sizeBytes: 26214401 })).rejects.toThrow(/check constraint/);
    const id = await newRelease(db, { sizeBytes: 26214400 });
    expect(typeof id).toBe('string');
  });

  it('rejects size_bytes 0, an unknown status and a duplicate bundle_version', async () => {
    await expect(newRelease(db, { sizeBytes: 0 })).rejects.toThrow(/check constraint/);
    await expect(newRelease(db, { status: 'FIXTURE-status' })).rejects.toThrow(/check constraint/);
    const bundleVersion = uniq('FIXTURE-bundle');
    await newRelease(db, { bundleVersion });
    await expect(newRelease(db, { bundleVersion })).rejects.toThrow(/unique|duplicate/);
  });
});
