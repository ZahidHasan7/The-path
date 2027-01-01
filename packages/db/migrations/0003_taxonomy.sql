-- 05_Schema §A.4 — taxonomy (the axes of §3's TIME × SITUATION × CHARACTER).
-- 06_Plan 1.3. No tree column anywhere in Part A: family is grouping only (05_Schema A.4).

CREATE TABLE period (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code         text NOT NULL UNIQUE,                 -- 'early-makkah','hijrah','madinah'
  name         text NOT NULL,
  description  text,
  hijri_start  text,                                 -- free text: '13 BH' — historians
  hijri_end    text,                                 -- disagree, so do not fake an integer
  order_index  smallint NOT NULL,
  UNIQUE (order_index)
);

CREATE TABLE time_band (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  position      band_position NOT NULL UNIQUE,       -- enum, §A.1
  label         text NOT NULL,                       -- 'Before Fajr'
  label_ar      text,
  starts_at     text NOT NULL,                       -- 'fajr' | 'sunrise' | 'dhuhr' | …
  ends_at       text NOT NULL,                       -- anchor-relative, never a clock time
  priority      smallint NOT NULL,                   -- §10 mode precedence tie-break
  CHECK (priority BETWEEN 1 AND 8)
);

CREATE TABLE time_band_enabled (                   -- §30: which slots V1 ships
  band_id    uuid NOT NULL REFERENCES time_band(id) ON DELETE CASCADE,
  enabled    boolean NOT NULL DEFAULT true,
  PRIMARY KEY (band_id)
);

CREATE TABLE situation (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code         text NOT NULL UNIQUE,                 -- 'anger','grief','receiving-harm'
  label        text NOT NULL,
  label_ar     text,
  family       text NOT NULL,                        -- grouping only; never a FK tree
  description  text,
  sort         smallint NOT NULL DEFAULT 0,
  v1           boolean NOT NULL DEFAULT false        -- §30: 8 authored, 4 shipped
);

CREATE TABLE character_trait (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code         text NOT NULL UNIQUE,                 -- 'self-control','mercy','justice'
  label        text NOT NULL,
  label_ar     text,
  description  text
);

CREATE TABLE event (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug             text NOT NULL UNIQUE,
  title            text NOT NULL,
  period_id        uuid NOT NULL REFERENCES period(id),
  order_index      smallint NOT NULL,                -- chronological position in the
                                                     -- 16-milestone timeline (§11)
  hijri_year       smallint,                         -- nullable: 'unknown' is valid
  hijri_month      smallint CHECK (hijri_month BETWEEN 1 AND 12),
  hijri_day        smallint CHECK (hijri_day BETWEEN 1 AND 30),
  gregorian_date   date,
  date_confidence  date_confidence NOT NULL,         -- §6 invariant 5
  location_name    text,
  context          text,
  significance     text,
  CHECK (date_confidence <> 'exact'
         OR (hijri_year IS NOT NULL OR gregorian_date IS NOT NULL)),
  UNIQUE (order_index)
);
CREATE INDEX idx_event_period ON event (period_id, order_index);
