import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { migratedDb } from './helpers';
import { seedAll } from '../../packages/db/test/fixtures';

// 06_Plan 1.10 — deterministic FIXTURE- content covering every table.

describe('06_Plan 1.10 fixture content', () => {
  let db: PGlite;

  beforeAll(async () => {
    db = await migratedDb();
    await seedAll(db);
  });

  afterAll(async () => {
    await db.close();
  });

  it('seeds 46 content_item_versions', async () => {
    const res = await db.query<{ n: number }>(
      `select count(*)::int as n from content_item_version`,
    );
    expect(res.rows[0]!.n).toBe(46);
  });

  it('every non-structural string literal in the fixture files carries FIXTURE-', async () => {
    const dir = fileURLToPath(new URL('../../packages/db/test/fixtures', import.meta.url));
    const structural = new Set([
      '@electric-sql/pglite',
      './licence',
      './taxonomy',
      './items',
      './practices',
      'query',
      '2027-01-01T00:00:00Z',
      'pre_fajr',
      'between_fajr_sunrise',
      'morning',
      'midday',
      'afternoon',
      'between_asr_maghrib',
      'evening',
      'night',
      'fajr',
      'sunrise',
      'exact',
      'unverified',
      'l3_graded_hadith',
      'l2_sahih_hadith',
      'situation_response',
      'draft',
      'sunnah_muakkadah',
      'final_signoff',
      'approved',
      'corrected',
      'narration',
      'content/items/FIXTURE.yaml', 'https://FIXTURE.example/bundle',
      'licence',
      'grade_source',
      'hadith_collection',
      'seerah_report',
      'period',
      'time_band',
      'situation',
      'character_trait',
      'event',
      'content_item',
      'content_item_version',
      'evidence_link',
      'practice',
      'practice_step',
      'errata_entry',
      'release',
      'review_record',
    ]);
    for (const file of await readdir(dir)) {
      if (!file.endsWith('.ts')) continue;
      const src = await readFile(join(dir, file), 'utf8');
      for (const m of src.matchAll(/'([^']*)'/g)) {
        const s = m[1]!;
        if (structural.has(s)) continue;
        expect(s, `${file}: ${s}`).toContain('FIXTURE-');
      }
    }
  });

  it('covers every Part A table with at least one row', async () => {
    for (const t of [
      'licence',
      'grade_source',
      'hadith_collection',
      'narration',
      'quran_reference',
      'seerah_report',
      'period',
      'time_band',
      'time_band_enabled',
      'situation',
      'character_trait',
      'event',
      'content_item',
      'content_item_version',
      'evidence_link',
      'item_situation',
      'item_time_band',
      'item_trait',
      'item_event',
      'practice',
      'practice_step',
      'practice_evidence_link',
      'review_record',
      'errata_entry',
      'release',
      'release_errata',
    ]) {
      const res = await db.query<{ n: number }>(`select count(*)::int as n from ${t}`);
      expect(res.rows[0]!.n).toBeGreaterThan(0);
    }
  });
});
