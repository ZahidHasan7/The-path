import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { migratedDb } from './helpers';

// 06_Plan 1.3 — 05_Schema §A.4 constraints, proven by rejected inserts.
// All text is FIXTURE- placeholder; no real religious content.

let seq = 0;
const uniq = (prefix: string) => `${prefix}-${++seq}`;

const migrationsDir = fileURLToPath(new URL('../../packages/db/migrations', import.meta.url));

describe('05_Schema §A.4 taxonomy', () => {
  let db: PGlite;
  let periodId: string;

  beforeAll(async () => {
    db = await migratedDb();
    const res = await db.query<{ id: string }>(
      `insert into period (code, name, order_index) values ($1, 'FIXTURE-period', $2) returning id`,
      [uniq('FIXTURE-p'), 1],
    );
    periodId = res.rows[0]!.id;
  });

  afterAll(async () => {
    await db.close();
  });

  it('accepts the taxonomy axes', async () => {
    await db.query(
      `insert into time_band (position, label, starts_at, ends_at, priority)
       values ('pre_fajr', 'FIXTURE-band', 'fajr', 'sunrise', 1)`,
    );
    await db.query(
      `insert into time_band_enabled (band_id) select id from time_band where position = 'pre_fajr'`,
    );
    await db.query(
      `insert into situation (code, label, family) values ($1, 'FIXTURE-situation', 'FIXTURE-family')`,
      [uniq('FIXTURE-sit')],
    );
    await db.query(`insert into character_trait (code, label) values ($1, 'FIXTURE-trait')`, [
      uniq('FIXTURE-trait'),
    ]);
    await db.query(
      `insert into event (slug, title, period_id, order_index, date_confidence)
       values ($1, 'FIXTURE-event', $2, 1, 'unknown')`,
      [uniq('FIXTURE-ev'), periodId],
    );
  });

  it("rejects an event with date_confidence 'exact' and both date columns null", async () => {
    await expect(
      db.query(
        `insert into event (slug, title, period_id, order_index, date_confidence)
         values ($1, 'FIXTURE-event', $2, $3, 'exact')`,
        [uniq('FIXTURE-ev'), periodId, 2],
      ),
    ).rejects.toThrow(/check constraint/);
  });

  it("accepts date_confidence 'exact' when one date column is present", async () => {
    await db.query(
      `insert into event (slug, title, period_id, order_index, hijri_year, date_confidence)
       values ($1, 'FIXTURE-event', $2, $3, 1, 'exact')`,
      [uniq('FIXTURE-ev'), periodId, 3],
    );
  });

  it('rejects a ninth value inserted into time_band.position', async () => {
    await expect(
      db.query(
        `insert into time_band (position, label, starts_at, ends_at, priority)
         values ('after_isha', 'FIXTURE-band', 'isha', 'fajr', 9)`,
      ),
    ).rejects.toThrow(/invalid input value for enum band_position/);
  });

  it('rejects a time_band priority outside 1..8', async () => {
    await expect(
      db.query(
        `insert into time_band (position, label, starts_at, ends_at, priority)
         values ('night', 'FIXTURE-band', 'isha', 'fajr', 9)`,
      ),
    ).rejects.toThrow(/check constraint/);
  });

  it('rejects hijri_month 13 and hijri_day 31', async () => {
    await expect(
      db.query(
        `insert into event (slug, title, period_id, order_index, hijri_month, date_confidence)
         values ($1, 'FIXTURE-event', $2, 4, 13, 'unknown')`,
        [uniq('FIXTURE-ev'), periodId],
      ),
    ).rejects.toThrow(/check constraint/);
    await expect(
      db.query(
        `insert into event (slug, title, period_id, order_index, hijri_day, date_confidence)
         values ($1, 'FIXTURE-event', $2, 5, 31, 'unknown')`,
        [uniq('FIXTURE-ev'), periodId],
      ),
    ).rejects.toThrow(/check constraint/);
  });

  it('rejects a duplicate event order_index', async () => {
    await db.query(
      `insert into event (slug, title, period_id, order_index, date_confidence)
       values ($1, 'FIXTURE-event', $2, 6, 'unknown')`,
      [uniq('FIXTURE-ev'), periodId],
    );
    await expect(
      db.query(
        `insert into event (slug, title, period_id, order_index, date_confidence)
         values ($1, 'FIXTURE-event', $2, 6, 'unknown')`,
        [uniq('FIXTURE-ev'), periodId],
      ),
    ).rejects.toThrow(/unique|duplicate/);
  });

  it('has no parent_id column and no FK on situation.family in any migration', async () => {
    const files = (await readdir(migrationsDir)).filter((f) => f.endsWith('.sql'));
    const all = (
      await Promise.all(files.map((f) => readFile(join(migrationsDir, f), 'utf8')))
    ).join('\n');
    // A.4: family is grouping only, never a FK tree. Nothing references situation
    // from the taxonomy migration itself, and no FK targets family anywhere.
    const taxonomyOnly = await readFile(join(migrationsDir, '0003_taxonomy.sql'), 'utf8');
    expect(all).not.toMatch(/parent_id/);
    expect(all).not.toMatch(/REFERENCES\s+situation\s*\(\s*family/);
    expect(taxonomyOnly).not.toMatch(/REFERENCES\s+situation\b/i);
  });
});
