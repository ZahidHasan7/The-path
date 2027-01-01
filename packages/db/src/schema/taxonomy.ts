import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  date,
  index,
  pgTable,
  smallint,
  text,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { bandPosition, dateConfidence } from '../enums';

// 05_Schema §A.4 — the axes of §3's TIME × SITUATION × CHARACTER.
// The SQL migration (0003_taxonomy.sql) is authoritative for names and constraints.
// There is no parent_id column anywhere: multi-path reachability comes from the
// join tables of §A.6, never from a tree.

export const period = pgTable(
  'period',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    code: text('code').notNull().unique(),
    name: text('name').notNull(),
    description: text('description'),
    hijriStart: text('hijri_start'),
    hijriEnd: text('hijri_end'),
    orderIndex: smallint('order_index').notNull(),
  },
  (t) => [unique('period_order_index_key').on(t.orderIndex)],
);

export const timeBand = pgTable(
  'time_band',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    position: bandPosition('position').notNull().unique(),
    label: text('label').notNull(),
    labelAr: text('label_ar'),
    startsAt: text('starts_at').notNull(),
    endsAt: text('ends_at').notNull(),
    priority: smallint('priority').notNull(),
  },
  (t) => [check('time_band_priority_check', sql`${t.priority} BETWEEN 1 AND 8`)],
);

// §30: which slots V1 ships — a flag, not a deletion.
export const timeBandEnabled = pgTable('time_band_enabled', {
  bandId: uuid('band_id')
    .primaryKey()
    .references(() => timeBand.id, { onDelete: 'cascade' }),
  enabled: boolean('enabled').notNull().default(true),
});

export const situation = pgTable('situation', {
  id: uuid('id').primaryKey().defaultRandom(),
  code: text('code').notNull().unique(),
  label: text('label').notNull(),
  labelAr: text('label_ar'),
  family: text('family').notNull(), // grouping only; never a FK tree
  description: text('description'),
  sort: smallint('sort').notNull().default(0),
  v1: boolean('v1').notNull().default(false),
});

export const characterTrait = pgTable('character_trait', {
  id: uuid('id').primaryKey().defaultRandom(),
  code: text('code').notNull().unique(),
  label: text('label').notNull(),
  labelAr: text('label_ar'),
  description: text('description'),
});

export const event = pgTable(
  'event',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: text('slug').notNull().unique(),
    title: text('title').notNull(),
    periodId: uuid('period_id')
      .notNull()
      .references(() => period.id),
    orderIndex: smallint('order_index').notNull(),
    hijriYear: smallint('hijri_year'),
    hijriMonth: smallint('hijri_month'),
    hijriDay: smallint('hijri_day'),
    gregorianDate: date('gregorian_date'),
    dateConfidence: dateConfidence('date_confidence').notNull(),
    locationName: text('location_name'),
    context: text('context'),
    significance: text('significance'),
  },
  (t) => [
    check('event_hijri_month_check', sql`${t.hijriMonth} BETWEEN 1 AND 12`),
    check('event_hijri_day_check', sql`${t.hijriDay} BETWEEN 1 AND 30`),
    check(
      'event_exact_date_check',
      sql`${t.dateConfidence} <> 'exact' OR (${t.hijriYear} IS NOT NULL OR ${t.gregorianDate} IS NOT NULL)`,
    ),
    unique('event_order_index_key').on(t.orderIndex),
    index('idx_event_period').on(t.periodId, t.orderIndex),
  ],
);
