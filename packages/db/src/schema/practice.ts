import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { practiceLevel } from '../enums';
import { evidenceLink } from './evidence';
import { contentItemVersion } from './items';
import { gradeSource } from './licence';

// 05_Schema §A.6 practice tables — the §8 rules as CHECKs.
// The SQL migration (0007_practice.sql) is authoritative.

export const practice = pgTable(
  'practice',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    versionId: uuid('version_id')
      .notNull()
      .references(() => contentItemVersion.id, { onDelete: 'cascade' }),
    slug: text('slug').notNull().unique(),
    title: text('title').notNull(),
    practiceLevel: practiceLevel('practice_level').notNull(),
    levelSourceId: uuid('level_source_id').references(() => gradeSource.id),
    school: text('school'), // §41.3 is OPEN — populated only if madhhab-aware
    conditions: text('conditions'),
    durationHint: text('duration_hint'),
    effort: text('effort'),
    isProductRecommendation: boolean('is_product_recommendation').notNull().default(false),
    derivationNote: text('derivation_note'),
    orderIndex: smallint('order_index').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check('practice_effort_check', sql`${t.effort} IN ('low','medium','high')`),
    // §8 rule 2: the first six enum values need a named level_source
    check(
      'practice_level_source_check',
      sql`${t.practiceLevel} IN ('historical_only','contextual') OR ${t.levelSourceId} IS NOT NULL`,
    ),
    // §8 rule 3: contextual practices must state their conditions
    check(
      'practice_contextual_conditions_check',
      sql`${t.practiceLevel} <> 'contextual' OR (${t.conditions} IS NOT NULL AND ${t.conditions} <> '')`,
    ),
    // a Level 6 recommendation carries its written derivation (§6 invariant 2)
    check(
      'practice_derivation_note_check',
      sql`${t.isProductRecommendation} = false OR (${t.derivationNote} IS NOT NULL AND ${t.derivationNote} <> '')`,
    ),
    unique('practice_version_order_index_key').on(t.versionId, t.orderIndex),
  ],
);

export const practiceStep = pgTable(
  'practice_step',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    practiceId: uuid('practice_id')
      .notNull()
      .references(() => practice.id, { onDelete: 'cascade' }),
    orderIndex: smallint('order_index').notNull(),
    text: text('text').notNull(),
  },
  (t) => [
    check('practice_step_order_index_check', sql`${t.orderIndex} >= 1`),
    unique('practice_step_practice_order_index_key').on(t.practiceId, t.orderIndex),
  ],
);

export const practiceEvidenceLink = pgTable(
  'practice_evidence_link',
  {
    practiceId: uuid('practice_id')
      .notNull()
      .references(() => practice.id, { onDelete: 'cascade' }),
    evidenceLinkId: uuid('evidence_link_id')
      .notNull()
      .references(() => evidenceLink.id, { onDelete: 'cascade' }),
  },
  (t) => [
    primaryKey({ columns: [t.practiceId, t.evidenceLinkId] }),
    index('idx_pel_link').on(t.evidenceLinkId),
  ],
);
