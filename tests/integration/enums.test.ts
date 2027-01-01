import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { practiceLevelValues } from '../../packages/db/src/enums';
import { migratedDb } from './helpers';

// 06_Plan 1.1 — migrations run in-process on pglite with the same SQL as the
// throwaway cluster (05_Schema D4).

// 05_Schema §A.1, sorted by name.
const enumTypes = [
  'band_position',
  'content_status',
  'date_confidence',
  'errata_action',
  'evidence_kind',
  'evidence_level',
  'practice_level',
  'review_decision',
  'review_stage',
];

describe('0000_enums', () => {
  let db: PGlite;

  beforeAll(async () => {
    db = await migratedDb();
  });

  afterAll(async () => {
    await db.close();
  });

  it('creates every enum type of 05_Schema §A.1', async () => {
    const res = await db.query<{ typname: string }>(
      "select typname from pg_type where typtype = 'e' order by typname",
    );
    expect(res.rows.map((row) => row.typname)).toEqual(enumTypes);
  });

  it('practice_level has exactly the eight §8 values, in order', async () => {
    const res = await db.query<{ values: string[] }>(
      'select enum_range(null::practice_level)::text[] as values',
    );
    const values = res.rows[0]?.values ?? [];
    expect(values.length).toBe(8);
    expect(values).toEqual([...practiceLevelValues]);
  });
});
