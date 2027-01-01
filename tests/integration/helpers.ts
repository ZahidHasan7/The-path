import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';

// Shared support for the Phase 1 migration tests (06_Plan 1.1-1.9).
// Every row is FIXTURE- placeholder; no real religious content.

export type Db = Pick<PGlite, 'query'>;

const migrationsDir = fileURLToPath(new URL('../../packages/db/migrations', import.meta.url));

// 05_Schema D4 — tests run the same migrations in-process on pglite.
// Migrations apply in filename order, so 0000_enums is always first.
export async function migratedDb(): Promise<PGlite> {
  const db = new PGlite();
  const files = (await readdir(migrationsDir)).filter((f) => f.endsWith('.sql')).sort();
  for (const file of files) {
    await db.exec(await readFile(join(migrationsDir, file), 'utf8'));
  }
  return db;
}

let seq = 0;
export const uniq = (prefix: string) => `${prefix}-${++seq}`;

async function insertId(db: Db, sql: string, params: (string | number | null)[]): Promise<string> {
  const res = await db.query<{ id: string }>(sql, params);
  return res.rows[0]!.id;
}

export function newLicence(db: Db): Promise<string> {
  return insertId(
    db,
    `insert into licence (code, source_work, holder, licence_status)
     values ($1, 'FIXTURE-work', 'FIXTURE-holder', 'unverified') returning id`,
    [uniq('FIXTURE-lic')],
  );
}

export function newGradeSource(db: Db): Promise<string> {
  return insertId(
    db,
    `insert into grade_source (code, name, work) values ($1, 'FIXTURE-name', 'FIXTURE-work') returning id`,
    [uniq('FIXTURE-gs')],
  );
}

export function newCollection(db: Db, licenceId: string): Promise<string> {
  return insertId(
    db,
    `insert into hadith_collection (code, name, author, numbering_edition, licence_id, level_ceiling)
     values ($1, 'FIXTURE-collection', 'FIXTURE-author', 'FIXTURE-edition', $2, 'l3_graded_hadith')
     returning id`,
    [uniq('FIXTURE-coll'), licenceId],
  );
}

export function newNarration(
  db: Db,
  collectionId: string,
  gradeSourceId: string | null,
  opts: {
    bookNumber?: number | null;
    hadithNumber?: number;
    scholarsDiffer?: boolean;
    gradeNotes?: string | null;
  } = {},
): Promise<string> {
  return insertId(
    db,
    `insert into narration
       (slug, collection_id, book_number, hadith_number, text_ara, text_eng, grade,
        grade_source_id, grade_notes, scholars_differ)
     values ($1, $2, $3, $4, 'FIXTURE-ara', 'FIXTURE-eng', 'FIXTURE-grade', $5, $6, $7)
     returning id`,
    [
      uniq('FIXTURE-narr'),
      collectionId,
      opts.bookNumber ?? null,
      opts.hadithNumber ?? ++seq,
      gradeSourceId,
      opts.gradeNotes ?? null,
      opts.scholarsDiffer ?? false,
    ],
  );
}

export function newItem(db: Db): Promise<string> {
  return insertId(
    db,
    `insert into content_item (slug, kind) values ($1, 'situation_response') returning id`,
    [uniq('FIXTURE-item')],
  );
}

export function newVersion(
  db: Db,
  itemId: string,
  opts: {
    versionNumber?: number;
    status?: string;
    isGenerated?: boolean;
    reviewedBy?: string | null;
    reviewedAt?: string | null;
  } = {},
): Promise<string> {
  const status = opts.status ?? 'draft';
  const reviewedBy = opts.reviewedBy === undefined ? 'FIXTURE-reviewer' : opts.reviewedBy;
  const reviewedAt = opts.reviewedAt === undefined ? '2027-01-01T00:00:00Z' : opts.reviewedAt;
  return insertId(
    db,
    `insert into content_item_version
       (content_item_id, version_number, status, title, know_md, understand_md, live_md,
        is_generated, source_yaml_path, content_hash, reviewed_by, reviewed_at)
     values ($1, $2, $3, 'FIXTURE-title', 'FIXTURE-know', 'FIXTURE-understand', 'FIXTURE-live',
             $4, 'content/items/FIXTURE.yaml', 'FIXTURE-hash', $5, $6)
     returning id`,
    [itemId, opts.versionNumber ?? 1, status, opts.isGenerated ?? false, reviewedBy, reviewedAt],
  );
}

export async function freshVersion(db: Db): Promise<{ itemId: string; versionId: string }> {
  const itemId = await newItem(db);
  return { itemId, versionId: await newVersion(db, itemId) };
}

export interface Refs {
  gradeSourceId: string;
  narrationId: string;
  quranReferenceId: string;
  seerahReportId: string;
}

// One licence, grade source, collection, narration, quran reference and seerah
// report — the minimum rows an evidence_link at level 1–4 needs.
export async function newRefs(db: Db): Promise<Refs> {
  const licenceId = await newLicence(db);
  const gradeSourceId = await newGradeSource(db);
  const collectionId = await newCollection(db, licenceId);
  const narrationId = await newNarration(db, collectionId, gradeSourceId);
  const quranReferenceId = await insertId(
    db,
    `insert into quran_reference (slug, surah_number, ayah_number, ayah_label, text_ara, licence_id)
     values ($1, 2, 283, 'FIXTURE-label', 'FIXTURE-ara', $2) returning id`,
    [uniq('FIXTURE-q'), licenceId],
  );
  const seerahReportId = await insertId(
    db,
    `insert into seerah_report (slug, source_work, author, reference, text_eng, licence_id)
     values ($1, 'FIXTURE-work', 'FIXTURE-author', 'FIXTURE-ref', 'FIXTURE-eng', $2) returning id`,
    [uniq('FIXTURE-s'), licenceId],
  );
  return { gradeSourceId, narrationId, quranReferenceId, seerahReportId };
}

export interface LinkOverrides {
  level?: string;
  kind?: string;
  quranReferenceId?: string | null;
  narrationId?: string | null;
  seerahReportId?: string | null;
  grade?: string | null;
  gradeSourceId?: string | null;
  quoteSnapshot?: string | null;
}

export function newLink(
  db: Db,
  itemId: string,
  versionId: string,
  refs: Refs,
  overrides: LinkOverrides = {},
): Promise<string> {
  return insertId(
    db,
    `insert into evidence_link
       (content_item_id, version_id, level, kind, quran_reference_id, narration_id,
        seerah_report_id, source_work, reference_number, grade, grade_source_id,
        confirmed_by, quote_snapshot)
     values ($1, $2, $3, $4, $5, $6, $7, 'FIXTURE-work', 'FIXTURE-ref', $8, $9,
             'FIXTURE-reviewer', $10)
     returning id`,
    [
      itemId,
      versionId,
      overrides.level ?? 'l2_sahih_hadith',
      overrides.kind ?? 'narration',
      overrides.quranReferenceId ?? null,
      overrides.narrationId === undefined ? refs.narrationId : overrides.narrationId,
      overrides.seerahReportId ?? null,
      overrides.grade === undefined ? 'FIXTURE-grade' : overrides.grade,
      overrides.gradeSourceId === undefined ? refs.gradeSourceId : overrides.gradeSourceId,
      overrides.quoteSnapshot === undefined ? 'FIXTURE-quote' : overrides.quoteSnapshot,
    ],
  );
}

export function newPractice(
  db: Db,
  versionId: string,
  opts: {
    practiceLevel?: string;
    levelSourceId?: string | null;
    conditions?: string | null;
    isProductRecommendation?: boolean;
    derivationNote?: string | null;
    orderIndex?: number;
  } = {},
): Promise<string> {
  return insertId(
    db,
    `insert into practice
       (version_id, slug, title, practice_level, level_source_id, conditions,
        is_product_recommendation, derivation_note, order_index)
     values ($1, $2, 'FIXTURE-practice', $3, $4, $5, $6, $7, $8)
     returning id`,
    [
      versionId,
      uniq('FIXTURE-practice'),
      opts.practiceLevel ?? 'sunnah_muakkadah',
      opts.levelSourceId === undefined ? null : opts.levelSourceId,
      opts.conditions ?? null,
      opts.isProductRecommendation ?? false,
      opts.derivationNote ?? null,
      opts.orderIndex ?? 1,
    ],
  );
}
