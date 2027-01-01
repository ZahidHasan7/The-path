import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { migratedDb } from './helpers';

// 06_Plan 1.2 — every CHECK of 05_Schema §A.2 and §A.3 is proven by a rejected insert.
// All text is FIXTURE- placeholder; no real religious content.

let seq = 0;
const uniq = (prefix: string) => `${prefix}-${++seq}`;

async function newLicence(db: PGlite): Promise<string> {
  const res = await db.query<{ id: string }>(
    `insert into licence (code, source_work, holder, licence_status, redistribution_allowed)
     values ($1, 'FIXTURE-work', 'FIXTURE-holder', 'unverified', false) returning id`,
    [uniq('FIXTURE-lic')],
  );
  return res.rows[0]!.id;
}

async function newGradeSource(db: PGlite): Promise<string> {
  const res = await db.query<{ id: string }>(
    `insert into grade_source (code, name, work) values ($1, 'FIXTURE-name', 'FIXTURE-work') returning id`,
    [uniq('FIXTURE-gs')],
  );
  return res.rows[0]!.id;
}

async function newCollection(db: PGlite, licenceId: string): Promise<string> {
  const res = await db.query<{ id: string }>(
    `insert into hadith_collection (code, name, author, numbering_edition, licence_id, level_ceiling)
     values ($1, 'FIXTURE-collection', 'FIXTURE-author', 'FIXTURE-edition', $2, 'l3_graded_hadith')
     returning id`,
    [uniq('FIXTURE-coll'), licenceId],
  );
  return res.rows[0]!.id;
}

async function newNarration(
  db: PGlite,
  collectionId: string,
  gradeSourceId: string | null,
  opts: {
    bookNumber?: number | null;
    hadithNumber?: number;
    scholarsDiffer?: boolean;
    gradeNotes?: string | null;
  } = {},
): Promise<string> {
  const res = await db.query<{ id: string }>(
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
  return res.rows[0]!.id;
}

describe('05_Schema §A.2 licence and §A.3 sources', () => {
  let db: PGlite;

  beforeAll(async () => {
    db = await migratedDb();
  });

  afterAll(async () => {
    await db.close();
  });

  it('accepts one valid row in each table', async () => {
    const licenceId = await newLicence(db);
    const gradeSourceId = await newGradeSource(db);
    const collectionId = await newCollection(db, licenceId);

    await db.query(
      `insert into quran_reference (slug, surah_number, ayah_number, ayah_label, text_ara, licence_id)
       values ($1, 2, 283, 'FIXTURE-label', 'FIXTURE-ara', $2)`,
      [uniq('FIXTURE-q'), licenceId],
    );
    await newNarration(db, collectionId, gradeSourceId, {
      bookNumber: 1,
      hadithNumber: 1,
      scholarsDiffer: true,
      gradeNotes: 'FIXTURE-notes',
    });
    await db.query(
      `insert into seerah_report (slug, source_work, author, reference, text_eng, licence_id)
       values ($1, 'FIXTURE-work', 'FIXTURE-author', 'FIXTURE-ref', 'FIXTURE-eng', $2)`,
      [uniq('FIXTURE-s'), licenceId],
    );

    const quran = await db.query<{ n: number }>(
      `select count(*)::int as n from quran_reference where slug like 'FIXTURE-q-%'`,
    );
    expect(quran.rows[0]!.n).toBeGreaterThanOrEqual(1);
  });

  it('rejects a narration without grade_source_id (§7 rule 1)', async () => {
    const licenceId = await newLicence(db);
    const collectionId = await newCollection(db, licenceId);
    await expect(newNarration(db, collectionId, null)).rejects.toThrow(/check constraint/);
  });

  it('rejects a narration with scholars_differ and no grade_notes (§8 rule 5)', async () => {
    const licenceId = await newLicence(db);
    const collectionId = await newCollection(db, licenceId);
    const gradeSourceId = await newGradeSource(db);
    await expect(
      newNarration(db, collectionId, gradeSourceId, { scholarsDiffer: true, gradeNotes: null }),
    ).rejects.toThrow(/check constraint/);
    await expect(
      newNarration(db, collectionId, gradeSourceId, { scholarsDiffer: true, gradeNotes: '' }),
    ).rejects.toThrow(/check constraint/);
  });

  it("rejects licence('cleared') with null holder", async () => {
    await expect(
      db.query(
        `insert into licence (code, source_work, holder, licence_status)
         values ($1, 'FIXTURE-work', null, 'cleared')`,
        [uniq('FIXTURE-lic')],
      ),
    ).rejects.toThrow(/not-null|null value/);
  });

  it('rejects redistribution_allowed on an unverified licence', async () => {
    await expect(
      db.query(
        `insert into licence (code, source_work, holder, licence_status, redistribution_allowed)
         values ($1, 'FIXTURE-work', 'FIXTURE-holder', 'unverified', true)`,
        [uniq('FIXTURE-lic')],
      ),
    ).rejects.toThrow(/check constraint/);
  });

  it('rejects a hadith_collection level_ceiling outside l2/l3', async () => {
    const licenceId = await newLicence(db);
    await expect(
      db.query(
        `insert into hadith_collection (code, name, author, numbering_edition, licence_id, level_ceiling)
         values ($1, 'FIXTURE-collection', 'FIXTURE-author', 'FIXTURE-edition', $2, 'l1_quran')`,
        [uniq('FIXTURE-coll'), licenceId],
      ),
    ).rejects.toThrow(/check constraint/);
  });

  it('rejects two narrations with the same collection, book and number', async () => {
    const licenceId = await newLicence(db);
    const collectionId = await newCollection(db, licenceId);
    const gradeSourceId = await newGradeSource(db);
    await newNarration(db, collectionId, gradeSourceId, { bookNumber: 7, hadithNumber: 6018 });
    await expect(
      newNarration(db, collectionId, gradeSourceId, { bookNumber: 7, hadithNumber: 6018 }),
    ).rejects.toThrow(/unique|duplicate/);
  });

  it('rejects a duplicate even when book_number is null (UNIQUE NULLS NOT DISTINCT)', async () => {
    const licenceId = await newLicence(db);
    const collectionId = await newCollection(db, licenceId);
    const gradeSourceId = await newGradeSource(db);
    const hadithNumber = ++seq;
    await newNarration(db, collectionId, gradeSourceId, { bookNumber: null, hadithNumber });
    await expect(
      newNarration(db, collectionId, gradeSourceId, { bookNumber: null, hadithNumber }),
    ).rejects.toThrow(/unique|duplicate/);
  });

  it('rejects a surah_number outside 1..114 and an ayah_number of 0', async () => {
    const licenceId = await newLicence(db);
    await expect(
      db.query(
        `insert into quran_reference (slug, surah_number, ayah_number, ayah_label, text_ara, licence_id)
         values ($1, 115, 1, 'FIXTURE-label', 'FIXTURE-ara', $2)`,
        [uniq('FIXTURE-q'), licenceId],
      ),
    ).rejects.toThrow(/check constraint/);
    await expect(
      db.query(
        `insert into quran_reference (slug, surah_number, ayah_number, ayah_label, text_ara, licence_id)
         values ($1, 1, 0, 'FIXTURE-label', 'FIXTURE-ara', $2)`,
        [uniq('FIXTURE-q'), licenceId],
      ),
    ).rejects.toThrow(/check constraint/);
  });
});
