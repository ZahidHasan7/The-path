import { seedItems } from './items';

type Db = {
  query<T = any>(sql: string, params?: any[]): Promise<{ rows: T[] }>;
  transaction<T>(cb: (tx: Db) => Promise<T>): Promise<T>;
};

let seq = 0;
const uniq = (prefix: string) => `${prefix}-${++seq}`;

async function insertId(db: Db, sql: string, params: (string | number | null)[]): Promise<string> {
  const res = await db.query<{ id: string }>(sql, params);
  return res.rows[0]!.id;
}

async function count(db: Db, table: string): Promise<number> {
  const res = await db.query<{ n: number }>(`select count(*)::int as n from ${table}`);
  return res.rows[0]!.n;
}

export async function seedPractices(db: Db): Promise<{ practiceCount: number }> {
  if ((await count(db, 'content_item')) === 0) await seedItems(db as any);

  if ((await count(db, 'practice')) > 0) {
    return { practiceCount: await count(db, 'practice') };
  }

  const gradeSources = await db.query<{ id: string }>(`select id from grade_source limit 1`);
  const gradeSourceId = gradeSources.rows[0]!.id;

  const versions = await db.query<{ id: string }>(`select id from content_item_version`);
  const evidenceLinks = await db.query<{ id: string; version_id: string }>(
    `select id, version_id from evidence_link`,
  );
  const linkByVersion = new Map(evidenceLinks.rows.map((r) => [r.version_id, r.id]));

  let practiceCount = 0;
  for (const v of versions.rows) {
    const linkId = linkByVersion.get(v.id);
    await db.transaction(async (tx) => {
      const practiceId = await insertId(
        tx,
        `insert into practice (version_id, slug, title, practice_level, level_source_id, conditions, is_product_recommendation, derivation_note, order_index) values ($1, $2, 'FIXTURE-practice', 'sunnah_muakkadah', $3, null, false, null, 1) returning id`,
        [v.id, uniq('FIXTURE-practice'), gradeSourceId],
      );
      await tx.query(
        `insert into practice_step (practice_id, order_index, text) values ($1, 1, 'FIXTURE-step')`,
        [practiceId],
      );
      if (linkId) {
        await tx.query(
          `insert into practice_evidence_link (practice_id, evidence_link_id) values ($1, $2)`,
          [practiceId, linkId],
        );
      }
    });
    practiceCount++;
  }

  if ((await count(db, 'errata_entry')) === 0) {
    await db.query(
      `insert into errata_entry (content_item_slug, version_number, action, reason, note) values ('FIXTURE-item-1', 1, 'corrected', 'FIXTURE-reason', 'FIXTURE-note')`,
    );
  }

  if ((await count(db, 'release')) === 0) {
    const releaseId = await insertId(
      db,
      `insert into release (bundle_version, schema_version, content_hash, url, size_bytes, item_count, evidence_link_count) values ('FIXTURE-release', 1, 'FIXTURE-hash', 'https://FIXTURE.example/bundle', 1000, 46, 46) returning id`,
      [],
    );
    const err = await db.query<{ id: string }>(`select id from errata_entry limit 1`);
    if (err.rows.length > 0) {
      await db.query(`insert into release_errata (release_id, errata_id) values ($1, $2)`, [
        releaseId,
        err.rows[0]!.id,
      ]);
    }
  }

  if ((await count(db, 'review_record')) === 0) {
    const v = await db.query<{ id: string }>(`select id from content_item_version limit 1`);
    await db.query(
      `insert into review_record (version_id, stage, decision, reviewer) values ($1, 'final_signoff', 'approved', 'FIXTURE-reviewer')`,
      [v.rows[0]!.id],
    );
  }

  return { practiceCount };
}

export const seedPractice = seedPractices;
export const seed = seedPractices;
export default seedPractices;
