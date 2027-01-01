import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { evidenceLevel } from '../enums';
import { gradeSource, licence } from './licence';

// 05_Schema §A.3 — primary evidence sources (Level 1, 2, 3, 4).
// The SQL migrations (0002_sources.sql) are authoritative; these definitions
// mirror the columns and constraints for typed queries.

export const quranReference = pgTable(
  'quran_reference',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: text('slug').notNull().unique(),
    surahNumber: smallint('surah_number').notNull(),
    ayahNumber: smallint('ayah_number').notNull(),
    ayahLabel: text('ayah_label').notNull(),
    textAra: text('text_ara').notNull(),
    translationText: text('translation_text'),
    translationId: text('translation_id'),
    licenceId: uuid('licence_id')
      .notNull()
      .references(() => licence.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check('quran_reference_surah_number_check', sql`${t.surahNumber} BETWEEN 1 AND 114`),
    check('quran_reference_ayah_number_check', sql`${t.ayahNumber} > 0`),
    unique('quran_reference_surah_number_ayah_number_key').on(t.surahNumber, t.ayahNumber),
    index('idx_quran_ref_surah').on(t.surahNumber, t.ayahNumber),
  ],
);

// Numbering is per-collection: the same book under two numbering schemes is two rows.
export const hadithCollection = pgTable(
  'hadith_collection',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    code: text('code').notNull().unique(),
    name: text('name').notNull(),
    author: text('author').notNull(),
    numberingEdition: text('numbering_edition').notNull(),
    licenceId: uuid('licence_id')
      .notNull()
      .references(() => licence.id),
    levelCeiling: evidenceLevel('level_ceiling').notNull(),
  },
  (t) => [
    check(
      'hadith_collection_level_ceiling_check',
      sql`${t.levelCeiling} IN ('l2_sahih_hadith','l3_graded_hadith')`,
    ),
  ],
);

export const narration = pgTable(
  'narration',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: text('slug').notNull().unique(),
    collectionId: uuid('collection_id')
      .notNull()
      .references(() => hadithCollection.id),
    bookNumber: integer('book_number'),
    bookLabel: text('book_label'),
    hadithNumber: integer('hadith_number').notNull(),
    textAra: text('text_ara').notNull(),
    textTranslit: text('text_translit'),
    textEng: text('text_eng').notNull(),
    chainSummary: text('chain_summary'),
    narratorCompanion: text('narrator_companion'),
    grade: text('grade').notNull(),
    gradeSourceId: uuid('grade_source_id').references(() => gradeSource.id),
    gradeNotes: text('grade_notes'),
    scholarsDiffer: boolean('scholars_differ').notNull().default(false),
    sourceUrl: text('source_url'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('narration_collection_book_hadith_key')
      .on(t.collectionId, t.bookNumber, t.hadithNumber)
      .nullsNotDistinct(),
    check(
      'narration_scholars_differ_notes_check',
      sql`${t.scholarsDiffer} = false OR (${t.gradeNotes} IS NOT NULL AND ${t.gradeNotes} <> '')`,
    ),
    check('narration_grade_source_check', sql`${t.gradeSourceId} IS NOT NULL`),
  ],
);

export const seerahReport = pgTable('seerah_report', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull().unique(),
  sourceWork: text('source_work').notNull(),
  author: text('author').notNull(),
  volume: text('volume'),
  bookSection: text('book_section'),
  pageOrYear: text('page_or_year'),
  reference: text('reference').notNull(),
  textEng: text('text_eng').notNull(),
  textAra: text('text_ara'),
  licenceId: uuid('licence_id')
    .notNull()
    .references(() => licence.id),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
