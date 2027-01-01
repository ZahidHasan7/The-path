import { sql } from 'drizzle-orm';
import { check, index, pgTable, primaryKey, smallint, uuid } from 'drizzle-orm/pg-core';
import { contentItemVersion } from './items';
import { characterTrait, event, situation, timeBand } from './taxonomy';

// 05_Schema §A.6 — the four M:N join tables. Each has composite PK
// (version_id, <axis>_id) and a reverse-lookup index on the axis side.
// The SQL migration (0006_joins.sql) is authoritative.

export const itemSituation = pgTable(
  'item_situation',
  {
    versionId: uuid('version_id')
      .notNull()
      .references(() => contentItemVersion.id, { onDelete: 'cascade' }),
    situationId: uuid('situation_id')
      .notNull()
      .references(() => situation.id),
    weight: smallint('weight').notNull().default(5),
  },
  (t) => [
    primaryKey({ columns: [t.versionId, t.situationId] }),
    check('item_situation_weight_check', sql`${t.weight} BETWEEN 1 AND 10`),
    index('idx_is_situation').on(t.situationId),
  ],
);

export const itemTimeBand = pgTable(
  'item_time_band',
  {
    versionId: uuid('version_id')
      .notNull()
      .references(() => contentItemVersion.id, { onDelete: 'cascade' }),
    timeBandId: uuid('time_band_id')
      .notNull()
      .references(() => timeBand.id),
  },
  (t) => [
    primaryKey({ columns: [t.versionId, t.timeBandId] }),
    index('idx_itb_band').on(t.timeBandId),
  ],
);

export const itemTrait = pgTable(
  'item_trait',
  {
    versionId: uuid('version_id')
      .notNull()
      .references(() => contentItemVersion.id, { onDelete: 'cascade' }),
    characterTraitId: uuid('character_trait_id')
      .notNull()
      .references(() => characterTrait.id),
    weight: smallint('weight').notNull().default(5),
  },
  (t) => [
    primaryKey({ columns: [t.versionId, t.characterTraitId] }),
    check('item_trait_weight_check', sql`${t.weight} BETWEEN 1 AND 10`),
    index('idx_it_trait').on(t.characterTraitId),
  ],
);

export const itemEvent = pgTable(
  'item_event',
  {
    versionId: uuid('version_id')
      .notNull()
      .references(() => contentItemVersion.id, { onDelete: 'cascade' }),
    eventId: uuid('event_id')
      .notNull()
      .references(() => event.id),
  },
  (t) => [primaryKey({ columns: [t.versionId, t.eventId] }), index('idx_ie_event').on(t.eventId)],
);
