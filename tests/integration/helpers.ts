import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';

// 05_Schema D4 — tests run the same migrations in-process on pglite.
// Migrations apply in filename order, so 0000_enums is always first.

const migrationsDir = fileURLToPath(new URL('../../packages/db/migrations', import.meta.url));

export async function migratedDb(): Promise<PGlite> {
  const db = new PGlite();
  const files = (await readdir(migrationsDir)).filter((f) => f.endsWith('.sql')).sort();
  for (const file of files) {
    await db.exec(await readFile(join(migrationsDir, file), 'utf8'));
  }
  return db;
}
