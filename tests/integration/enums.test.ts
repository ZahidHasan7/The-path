import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { practiceLevelValues } from '../../packages/db/src/enums';

// 06_Plan 1.1 — migrations run in-process on pglite with the same SQL as the
// throwaway cluster (05_Schema D4).

const migrationsDir = fileURLToPath(new URL('../../packages/db/migrations', import.meta.url));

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
    db = new PGlite();
    const files = (await readdir(migrationsDir)).filter((f) => f.endsWith('.sql')).sort();
    for (const file of files) {
      await db.exec(await readFile(join(migrationsDir, file), 'utf8'));
    }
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
