import { sql } from 'drizzle-orm';
import {
  type AnyPgColumn,
  boolean,
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { contentStatus } from '../enums';

// 05_Schema §A.5 — content_item is the stable identity; content_item_version is
// the immutable published artifact. The SQL migration (0004_items.sql) is
// authoritative; these definitions mirror its columns and constraints.
// The FK on content_item.current_version_id is added by the migration after the
// version table exists, so it is not declared here (circular reference).
// Status/content triggers (C2, C3) are installed in 0009_triggers.sql.

export const contentItem = pgTable(
  'content_item',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: text('slug').notNull().unique(),
    kind: text('kind').notNull(),
    currentVersionId: uuid('current_version_id'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check(
      'content_item_kind_check',
      sql`${t.kind} IN ('narrative','practice_set','timeline_entry','situation_response')`,
    ),
  ],
);

export const contentItemVersion = pgTable(
  'content_item_version',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    contentItemId: uuid('content_item_id')
      .notNull()
      .references(() => contentItem.id, { onDelete: 'cascade' }),
    versionNumber: integer('version_number').notNull(),
    status: contentStatus('status').notNull().default('draft'),
    title: text('title').notNull(),
    titleAr: text('title_ar'),
    knowMd: text('know_md').notNull(),
    understandMd: text('understand_md').notNull(),
    liveMd: text('live_md').notNull(),
    contextMd: text('context_md'),
    applicability: text('applicability'),
    conditions: text('conditions'),
    scholarlyNotes: text('scholarly_notes'),
    derivationNotes: text('derivation_notes'),
    isGenerated: boolean('is_generated').notNull().default(false),
    sourceYamlPath: text('source_yaml_path').notNull(),
    contentHash: text('content_hash').notNull(),
    reviewedBy: text('reviewed_by'),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    supersedesVersionId: uuid('supersedes_version_id').references(
      (): AnyPgColumn => contentItemVersion.id,
    ),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check('content_item_version_version_number_check', sql`${t.versionNumber} >= 1`),
    unique('content_item_version_item_number_key').on(t.contentItemId, t.versionNumber),
    check(
      'content_item_version_reviewer_check',
      sql`${t.status} IN ('draft','in_review','rejected') OR (${t.reviewedBy} IS NOT NULL AND ${t.reviewedAt} IS NOT NULL)`,
    ),
    check(
      'content_item_version_generated_check',
      sql`${t.isGenerated} = false OR ${t.status} IN ('draft','in_review','rejected')`,
    ),
    index('idx_civ_status').on(t.status, sql`${t.publishedAt} DESC`),
    index('idx_civ_item').on(t.contentItemId, sql`${t.versionNumber} DESC`),
    // C1: at most one published row per item (§6 invariant 4)
    uniqueIndex('uq_one_published')
      .on(t.contentItemId)
      .where(sql`${t.status} IN ('published','corrected')`),
  ],
);
