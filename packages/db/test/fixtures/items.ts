import type { PGlite } from '@electric-sql/pglite';
import { seedLicences } from './licence';
import { seedTaxonomy } from './taxonomy';

type Db = Pick<PGlite, 'query'>;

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

export async function seedItems(db: Db): Promise<{ itemCount: number; versionCount: number }> {
  if ((await count(db, 'licence')) === 0) await seedLicences(db);
  if ((await count(db, 'period')) === 0) await seedTaxonomy(db);

  if ((await count(db, 'content_item')) > 0) {
    const v = await count(db, 'content_item_version');
    return { itemCount: await count(db, 'content_item'), versionCount: v };
  }

  const gradeSources = await db.query<{ id: string }>(`select id from grade_source limit 1`);
  const gradeSourceId = gradeSources.rows[0]!.id;
  const narrations = await db.query<{ id: string }>(`select id from narration limit 1`);
  const narrationId = narrations.rows[0]!.id;

  const situations = await db.query<{ id: string }>(`select id from situation`);
  const timeBands = await db.query<{ id: string }>(`select id from time_band`);
  const traits = await db.query<{ id: string }>(`select id from character_trait`);
  const events = await db.query<{ id: string }>(`select id from event`);

  for (let i = 0; i < 46; i++) {
    const itemId = await insertId(
      db,
      `insert into content_item (slug, kind) values ($1, 'situation_response') returning id`,
      [uniq('FIXTURE-item')],
    );
    const versionId = await insertId(
      db,
      `insert into content_item_version (content_item_id, version_number, status, title, know_md, understand_md, live_md, is_generated, source_yaml_path, content_hash, reviewed_by, reviewed_at) values ($1, 1, 'draft', 'FIXTURE-title', 'FIXTURE-know', 'FIXTURE-understand', 'FIXTURE-live', false, 'content/items/FIXTURE.yaml', 'FIXTURE-hash', 'FIXTURE-reviewer', '2027-01-01T00:00:00Z') returning id`,
      [itemId],
    );

    const sitId = situations.rows[i % situations.rows.length]!.id;
    await db.query(
      `insert into item_situation (version_id, situation_id, weight) values ($1, $2, 5)`,
      [versionId, sitId],
    );

    const bandId = timeBands.rows[i % timeBands.rows.length]!.id;
    await db.query(`insert into item_time_band (version_id, time_band_id) values ($1, $2)`, [
      versionId,
      bandId,
    ]);

    const traitId = traits.rows[i % traits.rows.length]!.id;
    await db.query(
      `insert into item_trait (version_id, character_trait_id, weight) values ($1, $2, 5)`,
      [versionId, traitId],
    );

    if (events.rows.length > 0) {
      const evId = events.rows[i % events.rows.length]!.id;
      await db.query(`insert into item_event (version_id, event_id) values ($1, $2)`, [
        versionId,
        evId,
      ]);
    }

    await insertId(
      db,
      `insert into evidence_link (content_item_id, version_id, level, kind, narration_id, source_work, reference_number, grade, grade_source_id, confirmed_by, quote_snapshot) values ($1, $2, 'l2_sahih_hadith', 'narration', $3, 'FIXTURE-work', 'FIXTURE-ref', 'FIXTURE-grade', $4, 'FIXTURE-reviewer', 'FIXTURE-quote') returning id`,
      [itemId, versionId, narrationId, gradeSourceId],
    );
  }

  await db.query(
    `insert into errata_entry (content_item_slug, version_number, action, reason, note) values ('FIXTURE-item-1', 1, 'corrected', 'FIXTURE-reason', 'FIXTURE-note')`,
  );

  return { itemCount: 46, versionCount: 46 };
}

export const seedItem = seedItems;
export const seed = seedItems;
export default seedItems;
