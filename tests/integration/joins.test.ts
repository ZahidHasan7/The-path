import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { freshVersion, migratedDb, uniq } from './helpers';

// 06_Plan 1.6 — 05_Schema §A.6 join tables: composite PK and reverse index on
// every one. All text is FIXTURE- placeholder; no real religious content.

let order = 0;

interface Axes {
  versionId: string;
  situationId: string;
  timeBandId: string;
  characterTraitId: string;
  eventId: string;
}

async function newAxes(db: PGlite): Promise<Axes> {
  const period = await db.query<{ id: string }>(
    `insert into period (code, name, order_index) values ($1, 'FIXTURE-period', $2) returning id`,
    [uniq('FIXTURE-p'), ++order],
  );
  const band = await db.query<{ id: string }>(
    `insert into time_band (position, label, starts_at, ends_at, priority)
     values ('pre_fajr', 'FIXTURE-band', 'fajr', 'sunrise', 1)
     on conflict (position) do update set label = excluded.label returning id`,
  );
  const sit = await db.query<{ id: string }>(
    `insert into situation (code, label, family) values ($1, 'FIXTURE-situation', 'FIXTURE-family') returning id`,
    [uniq('FIXTURE-sit')],
  );
  const trait = await db.query<{ id: string }>(
    `insert into character_trait (code, label) values ($1, 'FIXTURE-trait') returning id`,
    [uniq('FIXTURE-trait')],
  );
  const ev = await db.query<{ id: string }>(
    `insert into event (slug, title, period_id, order_index, date_confidence)
     values ($1, 'FIXTURE-event', $2, $3, 'unknown') returning id`,
    [uniq('FIXTURE-ev'), period.rows[0]!.id, ++order],
  );
  return {
    versionId: (await freshVersion(db)).versionId,
    situationId: sit.rows[0]!.id,
    timeBandId: band.rows[0]!.id,
    characterTraitId: trait.rows[0]!.id,
    eventId: ev.rows[0]!.id,
  };
}

const expected = [
  { table: 'item_situation', pk: ['version_id', 'situation_id'], index: 'idx_is_situation' },
  { table: 'item_time_band', pk: ['version_id', 'time_band_id'], index: 'idx_itb_band' },
  { table: 'item_trait', pk: ['version_id', 'character_trait_id'], index: 'idx_it_trait' },
  { table: 'item_event', pk: ['version_id', 'event_id'], index: 'idx_ie_event' },
];

describe('05_Schema §A.6 join tables', () => {
  let db: PGlite;

  beforeAll(async () => {
    db = await migratedDb();
  });

  afterAll(async () => {
    await db.close();
  });

  it('accepts one link in each join table', async () => {
    const a = await newAxes(db);
    await db.query(`insert into item_situation (version_id, situation_id) values ($1, $2)`, [
      a.versionId,
      a.situationId,
    ]);
    await db.query(`insert into item_time_band (version_id, time_band_id) values ($1, $2)`, [
      a.versionId,
      a.timeBandId,
    ]);
    await db.query(`insert into item_trait (version_id, character_trait_id) values ($1, $2)`, [
      a.versionId,
      a.characterTraitId,
    ]);
    await db.query(`insert into item_event (version_id, event_id) values ($1, $2)`, [
      a.versionId,
      a.eventId,
    ]);
    const res = await db.query<{ n: number }>(`select count(*)::int as n from item_trait`);
    expect(res.rows[0]!.n).toBeGreaterThanOrEqual(1);
  });

  it.each(expected)(
    '$table has PK ($pk) and reverse index $index',
    async ({ table, pk, index }) => {
      const cols = await db.query<{ attname: string }>(
        `select a.attname
         from pg_index i
         join pg_class c on c.oid = i.indrelid
         join pg_attribute a on a.attrelid = c.oid and a.attnum = any(i.indkey)
         where c.relname = $1 and i.indisprimary
         order by array_position(i.indkey, a.attnum)`,
        [table],
      );
      expect(cols.rows.map((r) => r.attname)).toEqual(pk);

      const idx = await db.query<{ n: number }>(
        `select count(*)::int as n from pg_indexes where tablename = $1 and indexname = $2`,
        [table, index],
      );
      expect(idx.rows[0]!.n).toBe(1);
    },
  );

  it('rejects a duplicate link (composite PK)', async () => {
    const a = await newAxes(db);
    await db.query(`insert into item_situation (version_id, situation_id) values ($1, $2)`, [
      a.versionId,
      a.situationId,
    ]);
    await expect(
      db.query(`insert into item_situation (version_id, situation_id) values ($1, $2)`, [
        a.versionId,
        a.situationId,
      ]),
    ).rejects.toThrow(/unique|duplicate/);
  });

  it('rejects item_situation and item_trait weight outside 1..10', async () => {
    const a = await newAxes(db);
    await expect(
      db.query(`insert into item_situation (version_id, situation_id, weight) values ($1, $2, 0)`, [
        a.versionId,
        a.situationId,
      ]),
    ).rejects.toThrow(/check constraint/);
    await expect(
      db.query(
        `insert into item_trait (version_id, character_trait_id, weight) values ($1, $2, 11)`,
        [a.versionId, a.characterTraitId],
      ),
    ).rejects.toThrow(/check constraint/);
  });
});
