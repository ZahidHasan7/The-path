import { sql } from 'drizzle-orm';
import { boolean, check, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

// 05_Schema §A.2. The SQL migration (0001_licence.sql) is authoritative for names;
// these definitions mirror its columns and constraints for typed queries.
// §41.2 is OPEN: rows shipped today carry licence_status 'unverified'.

export const licence = pgTable(
  'licence',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    code: text('code').notNull().unique(),
    sourceWork: text('source_work').notNull(),
    holder: text('holder').notNull(),
    licenceStatus: text('licence_status').notNull(),
    termsUrl: text('terms_url'),
    attributionText: text('attribution_text'),
    redistributionAllowed: boolean('redistribution_allowed').notNull().default(false),
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check(
      'licence_status_check',
      sql`${t.licenceStatus} IN ('unverified','cleared','cleared_with_attribution','not_redistributable','public_domain')`,
    ),
    check(
      'licence_cleared_holder_check',
      sql`${t.licenceStatus} <> 'cleared' OR ${t.holder} IS NOT NULL`,
    ),
    check(
      'licence_redistribution_check',
      sql`${t.redistributionAllowed} = false OR ${t.licenceStatus} IN ('cleared','cleared_with_attribution','public_domain')`,
    ),
  ],
);

// §41.1 is OPEN; permitted_authority is the allowlist column that decision will populate.
export const gradeSource = pgTable('grade_source', {
  id: uuid('id').primaryKey().defaultRandom(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  work: text('work').notNull(),
  edition: text('edition'),
  permittedAuthority: boolean('permitted_authority').notNull().default(false),
  notes: text('notes'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
