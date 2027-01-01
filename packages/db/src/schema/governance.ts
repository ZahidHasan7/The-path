import { sql } from 'drizzle-orm';
import {
  bigint,
  check,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { errataAction, reviewDecision, reviewStage } from '../enums';
import { contentItemVersion } from './items';

// 05_Schema §A.7 governance and §A.8 release bookkeeping.
// The SQL migrations (0008_governance.sql, 0010_release.sql) are authoritative.
// `reviewer` stays free text until D1 names humans (01_PRD §9): no reviewer or
// user table exists here, on purpose.

export const reviewRecord = pgTable(
  'review_record',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    versionId: uuid('version_id')
      .notNull()
      .references(() => contentItemVersion.id, { onDelete: 'cascade' }),
    stage: reviewStage('stage').notNull(),
    decision: reviewDecision('decision').notNull(),
    reviewer: text('reviewer').notNull(),
    reviewerRole: text('reviewer_role'),
    notes: text('notes'),
    decidedAt: timestamp('decided_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check(
      'review_record_reviewer_role_check',
      sql`${t.reviewerRole} IN ('author','reviewer','lead')`,
    ),
    unique('review_record_version_stage_reviewer_key').on(t.versionId, t.stage, t.reviewer),
    index('idx_rr_version').on(t.versionId, t.decidedAt),
  ],
);

export const errataEntry = pgTable(
  'errata_entry',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    contentItemSlug: text('content_item_slug').notNull(),
    versionNumber: integer('version_number').notNull(),
    action: errataAction('action').notNull(),
    reason: text('reason').notNull(),
    note: text('note').notNull(),
    fixedInVersionNumber: integer('fixed_in_version_number'),
    publishedAt: timestamp('published_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('errata_entry_slug_version_action_key').on(t.contentItemSlug, t.versionNumber, t.action),
  ],
);

export const release = pgTable(
  'release',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    bundleVersion: text('bundle_version').notNull().unique(),
    schemaVersion: integer('schema_version').notNull(),
    contentHash: text('content_hash').notNull(),
    url: text('url').notNull(),
    sizeBytes: bigint('size_bytes', { mode: 'number' }).notNull(),
    itemCount: integer('item_count').notNull(),
    evidenceLinkCount: integer('evidence_link_count').notNull(),
    notes: text('notes'),
    status: text('status').notNull().default('ready'),
    minSupportedBundleVersion: text('min_supported_bundle_version'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check('release_status_check', sql`${t.status} IN ('ready','active','retired')`),
    // §39: <= 25 MB
    check('release_size_bytes_check', sql`${t.sizeBytes} > 0 AND ${t.sizeBytes} <= 26214400`),
  ],
);

export const releaseErrata = pgTable(
  'release_errata',
  {
    releaseId: uuid('release_id')
      .notNull()
      .references(() => release.id, { onDelete: 'cascade' }),
    errataId: uuid('errata_id')
      .notNull()
      .references(() => errataEntry.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.releaseId, t.errataId] })],
);
