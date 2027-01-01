import type { PGlite } from '@electric-sql/pglite';

type Db = Pick<PGlite, 'query'>;

let seq = 0;
const uniq = (prefix: string) => `${prefix}-${++seq}`;

async function insertId(
  db: Db,
  sql: string,
  params: (string | number | boolean | null)[],
): Promise<string> {
  const res = await db.query<{ id: string }>(sql, params);
  return res.rows[0]!.id;
}

async function count(db: Db, table: string): Promise<number> {
  const res = await db.query<{ n: number }>(`select count(*)::int as n from ${table}`);
  return res.rows[0]!.n;
}

export interface TaxonomyRefs {
  periodIds: string[];
  timeBandIds: string[];
  situationIds: string[];
  traitIds: string[];
  eventIds: string[];
}

export async function seedTaxonomy(db: Db): Promise<TaxonomyRefs> {
  if ((await count(db, 'period')) > 0) {
    const periodIds = (await db.query<{ id: string }>(`select id from period`)).rows.map(
      (r) => r.id,
    );
    const timeBandIds = (await db.query<{ id: string }>(`select id from time_band`)).rows.map(
      (r) => r.id,
    );
    const situationIds = (await db.query<{ id: string }>(`select id from situation`)).rows.map(
      (r) => r.id,
    );
    const traitIds = (await db.query<{ id: string }>(`select id from character_trait`)).rows.map(
      (r) => r.id,
    );
    const eventIds = (await db.query<{ id: string }>(`select id from event`)).rows.map((r) => r.id);
    return { periodIds, timeBandIds, situationIds, traitIds, eventIds };
  }

  const periodIds: string[] = [];
  for (let i = 0; i < 3; i++) {
    const id = await insertId(
      db,
      `insert into period (code, name, description, hijri_start, hijri_end, order_index) values ($1, 'FIXTURE-period', 'FIXTURE-desc', 'FIXTURE-start', 'FIXTURE-end', $2) returning id`,
      [uniq('FIXTURE-period'), i + 1],
    );
    periodIds.push(id);
  }

  const positions = [
    'pre_fajr',
    'between_fajr_sunrise',
    'morning',
    'midday',
    'afternoon',
    'between_asr_maghrib',
    'evening',
    'night',
  ] as const;
  const timeBandIds: string[] = [];
  for (let i = 0; i < positions.length; i++) {
    const id = await insertId(
      db,
      `insert into time_band (position, label, label_ar, starts_at, ends_at, priority) values ($1, 'FIXTURE-band', 'FIXTURE-ar', 'fajr', 'sunrise', $2) returning id`,
      [positions[i]!, i + 1],
    );
    timeBandIds.push(id);
    if (i < 4) {
      await db.query(`insert into time_band_enabled (band_id, enabled) values ($1, true)`, [id]);
    } else {
      await db.query(`insert into time_band_enabled (band_id, enabled) values ($1, false)`, [id]);
    }
  }

  const situationIds: string[] = [];
  const families = ['FIXTURE-family-a', 'FIXTURE-family-b'];
  for (let i = 0; i < 8; i++) {
    const id = await insertId(
      db,
      `insert into situation (code, label, label_ar, family, description, sort, v1) values ($1, 'FIXTURE-situation', 'FIXTURE-ar', $2, 'FIXTURE-desc', $3, $4) returning id`,
      [uniq('FIXTURE-sit'), families[i % families.length]!, i, i < 4],
    );
    situationIds.push(id);
  }

  const traitIds: string[] = [];
  for (let i = 0; i < 5; i++) {
    const id = await insertId(
      db,
      `insert into character_trait (code, label, label_ar, description) values ($1, 'FIXTURE-trait', 'FIXTURE-ar', 'FIXTURE-desc') returning id`,
      [uniq('FIXTURE-trait')],
    );
    traitIds.push(id);
  }

  const eventIds: string[] = [];
  for (let i = 0; i < 4; i++) {
    const id = await insertId(
      db,
      `insert into event (slug, title, period_id, order_index, hijri_year, hijri_month, hijri_day, date_confidence, location_name, context, significance) values ($1, 'FIXTURE-event', $2, $3, 1, 1, 1, 'exact', 'FIXTURE-loc', 'FIXTURE-context', 'FIXTURE-sig') returning id`,
      [uniq('FIXTURE-event'), periodIds[i % periodIds.length]!, i + 1],
    );
    eventIds.push(id);
  }

  return { periodIds, timeBandIds, situationIds, traitIds, eventIds };
}

export const seedTaxonomies = seedTaxonomy;
export const seedTaxonomy2 = seedTaxonomy;
export const seed = seedTaxonomy;
export default seedTaxonomy;
