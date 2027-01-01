import { sql } from 'drizzle-orm';
import { check, index, pgTable, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core';
import { evidenceKind, evidenceLevel } from '../enums';
import { contentItem, contentItemVersion } from './items';
import { gradeSource } from './licence';
import { narration, quranReference, seerahReport } from './sources';

// 05_Schema §A.6 evidence_link — the one-source-of-three CHECK and the level 1–4
// grade requirement. The SQL migration (0005_evidence.sql) is authoritative.

export const evidenceLink = pgTable(
  'evidence_link',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    contentItemId: uuid('content_item_id')
      .notNull()
      .references(() => contentItem.id, { onDelete: 'cascade' }),
    versionId: uuid('version_id')
      .notNull()
      .references(() => contentItemVersion.id, { onDelete: 'cascade' }),
    level: evidenceLevel('level').notNull(),
    kind: evidenceKind('kind').notNull(),
    quranReferenceId: uuid('quran_reference_id').references(() => quranReference.id),
    narrationId: uuid('narration_id').references(() => narration.id),
    seerahReportId: uuid('seerah_report_id').references(() => seerahReport.id),
    sourceWork: text('source_work').notNull(),
    bookChapter: text('book_chapter'),
    referenceNumber: text('reference_number').notNull(),
    grade: text('grade'),
    gradeSourceId: uuid('grade_source_id').references(() => gradeSource.id),
    confirmedBy: text('confirmed_by').notNull(),
    quoteSnapshot: text('quote_snapshot').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check(
      'evidence_link_one_source_check',
      sql`(${t.kind} = 'quran' AND ${t.quranReferenceId} IS NOT NULL AND ${t.narrationId} IS NULL AND ${t.seerahReportId} IS NULL) OR (${t.kind} = 'narration' AND ${t.narrationId} IS NOT NULL AND ${t.quranReferenceId} IS NULL AND ${t.seerahReportId} IS NULL) OR (${t.kind} = 'seerah_report' AND ${t.seerahReportId} IS NOT NULL AND ${t.quranReferenceId} IS NULL AND ${t.narrationId} IS NULL)`,
    ),
    check(
      'evidence_link_grade_check',
      sql`${t.level} IN ('l5_scholarly','l6_product') OR (${t.grade} IS NOT NULL AND ${t.gradeSourceId} IS NOT NULL)`,
    ),
    unique('evidence_link_version_kind_source_key')
      .on(t.versionId, t.kind, t.quranReferenceId, t.narrationId, t.seerahReportId)
      .nullsNotDistinct(),
    index('idx_ev_link_version').on(t.versionId, t.level),
    index('idx_ev_link_narr').on(t.narrationId),
    index('idx_ev_link_quran').on(t.quranReferenceId),
  ],
);
