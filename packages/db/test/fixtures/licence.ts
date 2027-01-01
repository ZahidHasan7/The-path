import type { PGlite } from '@electric-sql/pglite';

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

export interface LicenceRefs {
  licenceId: string;
  gradeSourceId: string;
  collectionId: string;
  narrationId: string;
  quranReferenceId: string;
  seerahReportId: string;
}

export async function seedLicences(db: Db): Promise<LicenceRefs> {
  if ((await count(db, 'licence')) > 0) {
    const licenceId = (await db.query<{ id: string }>(`select id from licence limit 1`)).rows[0]!
      .id;
    const gradeSourceId = (await db.query<{ id: string }>(`select id from grade_source limit 1`))
      .rows[0]!.id;
    const collectionId = (
      await db.query<{ id: string }>(`select id from hadith_collection limit 1`)
    ).rows[0]!.id;
    const narrationId = (await db.query<{ id: string }>(`select id from narration limit 1`))
      .rows[0]!.id;
    const quranReferenceId = (
      await db.query<{ id: string }>(`select id from quran_reference limit 1`)
    ).rows[0]!.id;
    const seerahReportId = (await db.query<{ id: string }>(`select id from seerah_report limit 1`))
      .rows[0]!.id;
    return {
      licenceId,
      gradeSourceId,
      collectionId,
      narrationId,
      quranReferenceId,
      seerahReportId,
    };
  }

  const licenceId = await insertId(
    db,
    `insert into licence (code, source_work, holder, licence_status) values ($1, 'FIXTURE-work', 'FIXTURE-holder', 'unverified') returning id`,
    [uniq('FIXTURE-lic')],
  );
  const gradeSourceId = await insertId(
    db,
    `insert into grade_source (code, name, work) values ($1, 'FIXTURE-name', 'FIXTURE-work') returning id`,
    [uniq('FIXTURE-gs')],
  );
  const collectionId = await insertId(
    db,
    `insert into hadith_collection (code, name, author, numbering_edition, licence_id, level_ceiling) values ($1, 'FIXTURE-collection', 'FIXTURE-author', 'FIXTURE-edition', $2, 'l3_graded_hadith') returning id`,
    [uniq('FIXTURE-coll'), licenceId],
  );
  const narrationId = await insertId(
    db,
    `insert into narration (slug, collection_id, book_number, hadith_number, text_ara, text_eng, grade, grade_source_id, scholars_differ) values ($1, $2, 1, 1, 'FIXTURE-ara', 'FIXTURE-eng', 'FIXTURE-grade', $3, false) returning id`,
    [uniq('FIXTURE-narr'), collectionId, gradeSourceId],
  );
  const quranReferenceId = await insertId(
    db,
    `insert into quran_reference (slug, surah_number, ayah_number, ayah_label, text_ara, licence_id) values ($1, 2, 283, 'FIXTURE-label', 'FIXTURE-ara', $2) returning id`,
    [uniq('FIXTURE-q'), licenceId],
  );
  const seerahReportId = await insertId(
    db,
    `insert into seerah_report (slug, source_work, author, reference, text_eng, licence_id) values ($1, 'FIXTURE-work', 'FIXTURE-author', 'FIXTURE-ref', 'FIXTURE-eng', $2) returning id`,
    [uniq('FIXTURE-s'), licenceId],
  );
  return { licenceId, gradeSourceId, collectionId, narrationId, quranReferenceId, seerahReportId };
}

export const seedLicence = seedLicences;
export const seed = seedLicences;
export default seedLicences;
