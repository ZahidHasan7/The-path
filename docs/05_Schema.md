# 05 — Data Schema

Project: **Live the Seerah ﷺ**
Doc revision: 2026-10-31
Implements: the entity model and the five invariants of `proposal/` §6, the
`practice_level` enum of §8, the evidence levels of §7, the state machine of §6,
the immutability + errata rules of §22.2, and the data classification of §35.
Engine: **Postgres 15.7** (measured on this machine, binaries in
`/Users/apple/postgresql/bin`). Defined with `drizzle-orm 0.45.4`, migrated with
`drizzle-kit 0.31.11`.

> **Reference notation.** A bare `§N` is a section of
> [`proposal/Live_the_Seerah_Product_Design_Proposal.md`](../proposal/Live_the_Seerah_Product_Design_Proposal.md).
> A section of another file in `docs/` is always written with its file name
> (`02_AppFlow` §5, `04_TRD` §7, `05_Schema` A.7, `06_Plan` 3.12).


There are **four** distinct stores and conflating them is the main way this
project gets broken:

```text
PART A  Postgres `seerah_authoring`   the authoritative corpus + governance.
        Written only by the pipeline, from git. Nobody logs in to it.
PART B  Client IndexedDB `lseerah`    the read-only bundle copy + the user's
        private device-local log. Never synced in V1.
PART C  Static bundle JSON            the wire format between A and B (§E).
PART D  The git YAML files            the human-editable source. A mirror of A,
        validated by zod before import; NOT a second source of truth.

V1 has NO server-side user table. That is a requirement, not an omission (§35,
04_TRD §1 and §8.1). Part F documents the shape of the V2 tables so nobody
invents them under pressure.
```

---

# Part A — Authoring Database

## A.0 Conventions

```text
ids            no identity columns, no sequences. Every primary key is
                 id uuid PRIMARY KEY DEFAULT gen_random_uuid()
               and the value is **supplied by the pipeline**, not left to the
               default, so the same YAML file produces the same uuid on a
               teammate's laptop and in CI. `gen_random_uuid()` (Postgres 15 core,
               no extension) stays as the default for rows with no natural key:
               join rows and review records.
slug           the stable public identifier. [a-z0-9][a-z0-9-]{1,63}, unique per
               table. This is what URLs, analytics and the errata list use.
               A slug never changes once published; renaming creates a new row
               and an errata redirect.
timestamps     timestamptz NOT NULL DEFAULT now(). Never `timestamp` — the dev
               box is Asia/Dhaka and the CI runner is UTC (04_TRD §2).
enums          real Postgres enum types (§A.1). A bad value fails at INSERT,
               which is stronger than a CHECK list because it also fails on a
               typo'd migration.
soft delete    none. Rows are not deleted; they move to `retired` (§A.4). A
               DELETE from a published version is blocked by trigger (§A.7).
case folding   taxonomy codes and slugs are stored lower-case, normalised by the
               pipeline; lookups use the unique index, not `lower()`.
naming         singular table names for entities, plural for join tables.
```

## A.1 Enum types

```sql
CREATE TYPE content_status      AS ENUM
  ('draft','in_review','approved','published','corrected','retired','rejected');

CREATE TYPE evidence_level      AS ENUM
  ('l1_quran','l2_sahih_hadith','l3_graded_hadith',
   'l4_seerah_report','l5_scholarly','l6_product');

CREATE TYPE evidence_kind       AS ENUM ('quran','narration','seerah_report');

CREATE TYPE practice_level      AS ENUM
  ('fard','sunnah_muakkadah','sunnah_ghayr_muakkadah','mustahabb',
   'mubah','adab','historical_only','contextual');
-- closed enum, exactly §8's eight values. Adding a ninth is a spec change.

CREATE TYPE date_confidence     AS ENUM ('exact','approximate','disputed','unknown');
-- 'unknown' is valid and expected (§6 invariant 5, §12).

CREATE TYPE review_stage        AS ENUM
  ('content_check','evidence_check','grading_check','final_signoff');

CREATE TYPE review_decision     AS ENUM ('approved','rejected','needs_changes');

CREATE TYPE errata_action       AS ENUM ('corrected','retracted');

CREATE TYPE band_position       AS ENUM
  ('pre_fajr','between_fajr_sunrise','morning','midday','afternoon',
   'between_asr_maghrib','evening','night');
-- the time_band slots; see §A.5 for why these are an enum and not rows
```

## A.2 Licence and source registry (must exist before any religious text)

```sql
-- Which edition, whose translation, under what terms. §37's five licensing
-- checks land here. §41.2 is OPEN: every row shipped today is a placeholder
-- with licence_status 'unverified', and the pipeline refuses to bundle an item
-- whose sources are all unverified (check A.7 C3).
CREATE TABLE licence (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code              text NOT NULL UNIQUE,            -- e.g 'lic-khatib-ccby-1'
  source_work       text NOT NULL,                   -- e.g 'Quran — Khalifa edition'
  holder            text NOT NULL,
  licence_status    text NOT NULL
                    CHECK (licence_status IN
                      ('unverified','cleared','cleared_with_attribution',
                       'not_redistributable','public_domain')),
  terms_url         text,                            -- absolute https URL
  attribution_text  text,                            -- verbatim string the UI must show
  redistribution_allowed boolean NOT NULL DEFAULT false,
  notes             text,
  created_at        timestamptz NOT NULL DEFAULT now(),
  CHECK (licence_status <> 'cleared' OR holder IS NOT NULL),
  CHECK (redistribution_allowed = false
         OR licence_status IN ('cleared','cleared_with_attribution','public_domain'))
);

-- The named authority behind one authenticity grading (§7: "a grade must name
-- its source"). §41.1 is OPEN; permitted_authority is the allowlist column that
-- decision will populate.
CREATE TABLE grade_source (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code                text NOT NULL UNIQUE,          -- 'al-albani','ibn-hajar','al-arnaout'
  name                text NOT NULL,
  work                text NOT NULL,                 -- the book the grade comes from
  edition             text,
  permitted_authority boolean NOT NULL DEFAULT false,
  notes               text,
  created_at          timestamptz NOT NULL DEFAULT now()
);
```

## A.3 Primary evidence sources (Level 1, 2, 3, 4)

```sql
CREATE TABLE quran_reference (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug              text NOT NULL UNIQUE,            -- '2-283'
  surah_number      smallint NOT NULL CHECK (surah_number BETWEEN 1 AND 114),
  ayah_number       smallint NOT NULL CHECK (ayah_number > 0),
  ayah_label        text NOT NULL,                   -- display 'Al-Baqarah 2:283'
  text_ara          text NOT NULL,                   -- UTHMANIC SCRIPT ONLY, stored once
  translation_text  text,                            -- may be NULL until §41.2 clears one
  translation_id    text,                            -- edition key, e.g 'sahih-international'
  licence_id        uuid NOT NULL REFERENCES licence(id),
  created_at        timestamptz NOT NULL DEFAULT now(),
  UNIQUE (surah_number, ayah_number)
);
CREATE INDEX idx_quran_ref_surah ON quran_reference (surah_number, ayah_number);

CREATE TABLE hadith_collection (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code          text NOT NULL UNIQUE,                -- 'bukhari','muslim','abuDawud'
  name          text NOT NULL,
  author        text NOT NULL,
  numbering_edition text NOT NULL,                   -- WHICH numbering; §37 convention
  licence_id    uuid NOT NULL REFERENCES licence(id),
  level_ceiling evidence_level NOT NULL              -- which L2/L3 this collection can reach
                    CHECK (level_ceiling IN ('l2_sahih_hadith','l3_graded_hadith'))
);
-- `numbering_edition` is NOT NULL because "Sahih al-Bukhari 6018" is ambiguous
-- across Fath al-Bari / Abdul Baqi / standard numbers. This column is the
-- resolution and §37 requires it.

CREATE TABLE narration (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug               text NOT NULL UNIQUE,           -- 'bukhari-6018-baqi'
  collection_id      uuid NOT NULL REFERENCES hadith_collection(id),
  book_number        integer,
  book_label         text,
  hadith_number      integer NOT NULL,
  text_ara           text NOT NULL,
  text_translit      text,
  text_eng           text NOT NULL,
  chain_summary      text,                           -- narrator chain, condensed
  narrator_companion text,                           -- who reported it (e.g 'Abu Hurayrah')
  grade              text NOT NULL,                  -- 'sahih','hasan','daif','munkar'
  grade_source_id    uuid REFERENCES grade_source(id),
  grade_notes        text,                           -- including "scholars differ" (§8 rule 5)
  scholars_differ    boolean NOT NULL DEFAULT false,
  source_url         text,
  created_at         timestamptz NOT NULL DEFAULT now(),
  UNIQUE NULLS NOT DISTINCT (collection_id, book_number, hadith_number),
  -- scholars_differ = true REQUIRES grade_notes explaining the difference:
  CHECK (scholars_differ = false OR (grade_notes IS NOT NULL AND grade_notes <> '')),
  -- a grade is not admissible without a named authority (§7 rule 1)
  CHECK (grade_source_id IS NOT NULL)
);
```

`UNIQUE NULLS NOT DISTINCT` requires Postgres 15+. The dev machine runs 15.7
(`04_TRD` §2). The hosted project's major version is **measured, not assumed** —
`06_Plan` 0.8 reads `current_setting('server_version_num')::int` off it and the
migration run refuses to start below 150000, because both uses of this clause —
`narration` in A.3 and `evidence_link` in A.6 — would otherwise fail with a syntax
error that reads like a typo. `hadith_number`
is `NOT NULL` while `book_number` is nullable, and with `NULLS NOT DISTINCT` two
rows with `book_number IS NULL` and the same `hadith_number` in the same
collection collide — which is the intent.

**Numbering is per-collection, not per-narration.** `hadith_collection`
owns `numbering_edition`, so the same book under two numbering schemes is two
`hadith_collection` rows (`bukhari-baqi`, `bukhari-fath-al-bari`), each with its
own `narration` rows. This is why "Sahih al-Bukhari 6018" must never be shown as
a bare number: the reference string the UI renders is
`collection.name + ' ' + hadith_number + ' (' + numbering_edition + ')'`, built
by the client from these columns rather than from a free-text field. Decide it
here rather than in three components.

```sql
CREATE TABLE seerah_report (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug           text NOT NULL UNIQUE,
  source_work    text NOT NULL,                      -- 'Sirah Ibn Hisham'
  author         text NOT NULL,
  volume         text,
  book_section   text,
  page_or_year   text,
  reference      text NOT NULL,                      -- the human-readable citation
  text_eng       text NOT NULL,
  text_ara       text,
  licence_id     uuid NOT NULL REFERENCES licence(id),
  created_at     timestamptz NOT NULL DEFAULT now()
);
```

## A.4 Taxonomy (the axes of §3's TIME × SITUATION × CHARACTER)

```sql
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
-- Bands are anchored to PRAYER times, not to hours, because the app's own
-- premise (§4.1, §10) is "before Fajr", which moves with the season.
-- The 8 slots are an enum so a bad band cannot be inserted, and so §30's
-- "4 bands in V1" is expressible as an enabled flag rather than a deletion.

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
-- 8 situations, all authored in the taxonomy on day one (PRD §7) even though V1
-- ships 4 of them as content. `v1` is a flag, not a deletion, so the picker UI
-- does not have to be rewritten when the other four get items.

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
-- NOTE the CHECK: an event claiming 'exact' must carry a date. `unknown` events
-- must still be displayable — 02_AppFlow §8's date_confidence rendering rules
-- cover that.
CREATE INDEX idx_event_period ON event (period_id, order_index);
```

**§6's "not a tree" erratum is implemented here:** there is no `parent_id`
column anywhere in Part A. Multi-path reachability comes from the join tables in
A.6, which is the point of the model.

## A.5 Content items and their versions

`content_item` is the stable identity; `content_item_version` is the immutable
published artifact. This split is what makes §6 invariant 4 ("immutable once
published; edits create a new version, prior version retained with its own
review chain") expressible in Postgres.

```sql
CREATE TABLE content_item (
  id                     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug                   text NOT NULL UNIQUE,
  kind                   text NOT NULL CHECK (kind IN
                          ('narrative','practice_set','timeline_entry','situation_response')),
  current_version_id     uuid,                       -- FK added after the version table
  created_at             timestamptz NOT NULL DEFAULT now(),
  updated_at             timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE content_item_version (
  id                     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content_item_id        uuid NOT NULL REFERENCES content_item(id) ON DELETE CASCADE,
  version_number         integer NOT NULL CHECK (version_number >= 1),
  status                 content_status NOT NULL DEFAULT 'draft',
  title                  text NOT NULL,
  title_ar               text,
  -- the three-layer template (§14: KNOW → UNDERSTAND → LIVE). NOT NULL is the
  -- schema enforcing the template; an item cannot skip a layer.
  know_md                text NOT NULL,
  understand_md          text NOT NULL,
  live_md                text NOT NULL,
  context_md             text,                        -- historical setting
  applicability          text,                        -- when/for whom it applies
  conditions             text,                        -- REQUIRED when a practice is 'contextual'
  scholarly_notes        text,                        -- Level 5 content (§7)
  derivation_notes       text,                        -- REQUIRED for Level 6 (§6 invariant 2)
  is_generated           boolean NOT NULL DEFAULT false,   -- §6 invariant 3
  source_yaml_path       text NOT NULL,               -- provenance: which git file made this
  content_hash           text NOT NULL,               -- sha256 over the normalised YAML
  reviewed_by            text,                         -- named reviewer (§22.1)
  reviewed_at            timestamptz,
  published_at           timestamptz,
  supersedes_version_id  uuid REFERENCES content_item_version(id),
  created_at             timestamptz NOT NULL DEFAULT now(),
  updated_at             timestamptz NOT NULL DEFAULT now(),
  UNIQUE (content_item_id, version_number),
  -- an approved-or-later version must have a named reviewer
  CHECK (status IN ('draft','in_review','rejected')
         OR (reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)),
  -- AI-generated text may never sit in a Level 1–5 slot (§6 invariant 3,
  -- 04_TRD S1). Structural, not a lint: if is_generated is true the only legal
  -- status is draft/in_review/rejected, i.e. it can never be published.
  CHECK (is_generated = false
         OR status IN ('draft','in_review','rejected'))
);

ALTER TABLE content_item
  ADD CONSTRAINT fk_item_current_version
  FOREIGN KEY (current_version_id) REFERENCES content_item_version(id);

CREATE INDEX idx_civ_status ON content_item_version (status, published_at DESC);
CREATE INDEX idx_civ_item   ON content_item_version (content_item_id, version_number DESC);
```

## A.6 Relationships — every `M:N` in §6 is a real join table

```sql
-- content_item_version ──M:N── evidence sources, via evidence_link (§6)
CREATE TABLE evidence_link (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content_item_id    uuid NOT NULL REFERENCES content_item(id) ON DELETE CASCADE,
  version_id         uuid NOT NULL REFERENCES content_item_version(id) ON DELETE CASCADE,
  level              evidence_level NOT NULL,
  kind               evidence_kind NOT NULL,
  quran_reference_id uuid REFERENCES quran_reference(id),
  narration_id       uuid REFERENCES narration(id),
  seerah_report_id   uuid REFERENCES seerah_report(id),
  -- §6 invariant 1: source work, book/chapter, reference number, grade,
  -- grade_source and confirming reviewer are ALL present on every link
  source_work        text NOT NULL,
  book_chapter       text,
  reference_number   text NOT NULL,
  grade              text,
  grade_source_id    uuid REFERENCES grade_source(id),
  confirmed_by       text NOT NULL,                  -- the reviewer who confirmed it
  quote_snapshot     text NOT NULL,                  -- the EXACT string the UI renders
  created_at         timestamptz NOT NULL DEFAULT now(),
  -- exactly one source, matching kind
  CHECK (
    (kind = 'quran'          AND quran_reference_id IS NOT NULL
                               AND narration_id IS NULL AND seerah_report_id IS NULL)
    OR (kind = 'narration'   AND narration_id IS NOT NULL
                               AND quran_reference_id IS NULL AND seerah_report_id IS NULL)
    OR (kind = 'seerah_report' AND seerah_report_id IS NOT NULL
                               AND quran_reference_id IS NULL AND narration_id IS NULL)
  ),
  -- invariant 1 enforced: levels 1–4 require a named grade authority
  CHECK (level IN ('l5_scholarly','l6_product')
         OR (grade IS NOT NULL AND grade_source_id IS NOT NULL)),
  -- one link per source per version
  UNIQUE NULLS NOT DISTINCT (version_id, kind,
                             quran_reference_id, narration_id, seerah_report_id)
);
CREATE INDEX idx_ev_link_version ON evidence_link (version_id, level);
CREATE INDEX idx_ev_link_narr    ON evidence_link (narration_id);
CREATE INDEX idx_ev_link_quran   ON evidence_link (quran_reference_id);

-- The remaining M:N edges of §6
CREATE TABLE item_situation (
  version_id    uuid NOT NULL REFERENCES content_item_version(id) ON DELETE CASCADE,
  situation_id  uuid NOT NULL REFERENCES situation(id),
  weight        smallint NOT NULL DEFAULT 5 CHECK (weight BETWEEN 1 AND 10),
  PRIMARY KEY (version_id, situation_id)
);
CREATE TABLE item_time_band (
  version_id   uuid NOT NULL REFERENCES content_item_version(id) ON DELETE CASCADE,
  time_band_id uuid NOT NULL REFERENCES time_band(id),
  PRIMARY KEY (version_id, time_band_id)
);
CREATE TABLE item_trait (
  version_id          uuid NOT NULL REFERENCES content_item_version(id) ON DELETE CASCADE,
  character_trait_id  uuid NOT NULL REFERENCES character_trait(id),
  weight              smallint NOT NULL DEFAULT 5 CHECK (weight BETWEEN 1 AND 10),
  PRIMARY KEY (version_id, character_trait_id)
);
CREATE TABLE item_event (
  version_id  uuid NOT NULL REFERENCES content_item_version(id) ON DELETE CASCADE,
  event_id    uuid NOT NULL REFERENCES event(id),
  PRIMARY KEY (version_id, event_id)
);
-- reverse-lookup indexes: the hot path in 02_AppFlow §7's retrieval is
-- "given a situation/band, which published versions?" — so every join table is
-- indexed on the NON-version side too.
CREATE INDEX idx_is_situation ON item_situation (situation_id);
CREATE INDEX idx_itb_band     ON item_time_band (time_band_id);
CREATE INDEX idx_it_trait     ON item_trait (character_trait_id);
CREATE INDEX idx_ie_event     ON item_event (event_id);

-- content_item ──1:N── practice, but practice ──M:N── evidence_link (§6)
CREATE TABLE practice (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  version_id       uuid NOT NULL REFERENCES content_item_version(id) ON DELETE CASCADE,
  slug             text NOT NULL UNIQUE,
  title            text NOT NULL,                    -- 'Pause before responding'
  practice_level   practice_level NOT NULL,          -- exactly one (§8 rule 1)
  level_source_id  uuid REFERENCES grade_source(id),
  school           text,                             -- nullable; §41.3 is OPEN —
                                                    -- populated only if madhhab-aware
  conditions       text,                             -- REQUIRED when 'contextual' (§8 rule 3)
  duration_hint    text,                             -- '2 breaths', 'under 5 minutes'
  effort           text CHECK (effort IN ('low','medium','high')),
  is_product_recommendation boolean NOT NULL DEFAULT false,  -- Level 6 (§7)
  derivation_note  text,
  order_index      smallint NOT NULL DEFAULT 1,
  created_at       timestamptz NOT NULL DEFAULT now(),
  -- §8 rule 2: the first six enum values need a named level_source;
  -- historical_only and contextual are assigned by the product.
  CHECK (practice_level IN ('historical_only','contextual')
         OR level_source_id IS NOT NULL),
  -- §8 rule 3: contextual practices must state their conditions
  CHECK (practice_level <> 'contextual'
         OR (conditions IS NOT NULL AND conditions <> '')),
  -- a Level 6 recommendation carries its written derivation (§6 invariant 2)
  CHECK (is_product_recommendation = false
         OR (derivation_note IS NOT NULL AND derivation_note <> '')),
  UNIQUE (version_id, order_index)
);

CREATE TABLE practice_step (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  practice_id  uuid NOT NULL REFERENCES practice(id) ON DELETE CASCADE,
  order_index  smallint NOT NULL CHECK (order_index >= 1),
  text         text NOT NULL,
  UNIQUE (practice_id, order_index)
);

CREATE TABLE practice_evidence_link (
  practice_id     uuid NOT NULL REFERENCES practice(id) ON DELETE CASCADE,
  evidence_link_id uuid NOT NULL REFERENCES evidence_link(id) ON DELETE CASCADE,
  PRIMARY KEY (practice_id, evidence_link_id)
);
CREATE INDEX idx_pel_link ON practice_evidence_link (evidence_link_id);
```

## A.7 Governance — review records, invariants, immutability

```sql
CREATE TABLE review_record (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  version_id     uuid NOT NULL REFERENCES content_item_version(id) ON DELETE CASCADE,
  stage          review_stage NOT NULL,
  decision       review_decision NOT NULL,
  reviewer       text NOT NULL,                      -- named human (§22.1)
  reviewer_role  text CHECK (reviewer_role IN ('author','reviewer','lead')),
  notes          text,
  decided_at     timestamptz NOT NULL DEFAULT now(),
  -- one decision per stage per version; a re-review is a NEW VERSION (§22.2)
  UNIQUE (version_id, stage, reviewer)
);
CREATE INDEX idx_rr_version ON review_record (version_id, decided_at);

CREATE TABLE errata_entry (
  id                     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content_item_slug      text NOT NULL,              -- slug, not uuid: this list ships
                                                     -- to clients that only know slugs
  version_number         integer NOT NULL,
  action                 errata_action NOT NULL,
  reason                 text NOT NULL,
  note                   text NOT NULL,              -- user-facing copy
  fixed_in_version_number integer,
  published_at           timestamptz NOT NULL DEFAULT now(),
  UNIQUE (content_item_slug, version_number, action)
);

-- Four more structural constraints, expressed as CHECKs / partial uniques so
-- they are enforced by the database and not by an author's diligence.

-- C1  a version may have at most one published row per item  (§6 invariant 4)
--     shipped in 0004_items, not 0009: it is an index on content_item_version
--     itself and needs no other table to exist
CREATE UNIQUE INDEX uq_one_published
  ON content_item_version (content_item_id)
  WHERE status IN ('published','corrected');

-- C2  every published version must have gone through final_signoff
--     (partial unique: a version with no signoff cannot be marked published)
CREATE OR REPLACE FUNCTION fn_assert_publishable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status IN ('published','corrected') THEN
    IF NOT EXISTS (SELECT 1 FROM review_record rr
                   WHERE rr.version_id = NEW.id
                     AND rr.stage = 'final_signoff'
                     AND rr.decision = 'approved') THEN
      RAISE EXCEPTION 'version % cannot be published without an approved final_signoff',
        NEW.id;
    END IF;
    IF NEW.reviewed_by IS NULL OR NEW.reviewed_at IS NULL THEN
      RAISE EXCEPTION 'version % must name a reviewer before publishing', NEW.id;
    END IF;
  END IF;
  RETURN NEW;
END $$;
-- the trigger statement for this function is in A.7.1 — it is a DEFERRABLE
-- constraint trigger, not a plain trigger

-- C3  no published version is modified or deleted  (§6 invariant 4)
CREATE OR REPLACE FUNCTION fn_block_mutation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.status IN ('published','corrected','retired') THEN
    RAISE EXCEPTION 'content_item_version % is % and immutable; create a new version',
      OLD.id, OLD.status;
  END IF;
  -- BEFORE UPDATE must return NEW; returning OLD discards the change silently.
  -- Deviation from the first draft of A.7, recorded by 06_Plan 1.9: the draft
  -- returned OLD for both UPDATE and DELETE, so updating a non-published row
  -- succeeded with zero effect.
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_block_mutation
  BEFORE UPDATE OR DELETE ON content_item_version
  FOR EACH ROW EXECUTE FUNCTION fn_block_mutation();

-- C4  every published practice is backed by >=1 evidence_link at Level 1–4,
--     or is an explicitly signed-off Level 6  (§6 invariant 2)
CREATE OR REPLACE FUNCTION fn_assert_practice_evidence() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.practice_level NOT IN ('historical_only','contextual')
     AND NOT NEW.is_product_recommendation THEN
    IF NOT EXISTS (
      SELECT 1 FROM practice_evidence_link pel
      JOIN evidence_link el ON el.id = pel.evidence_link_id
      WHERE pel.practice_id = NEW.id
        AND el.level IN ('l1_quran','l2_sahih_hadith','l3_graded_hadith','l4_seerah_report'))
    THEN
      RAISE EXCEPTION 'practice % has no Level 1–4 evidence', NEW.id;
    END IF;
  END IF;
  RETURN NEW;
END $$;
-- the trigger statement for this function is in A.7.1
```

C4 and C2 need to see rows the same transaction inserts later, so they are
**constraint triggers deferred to COMMIT**, not plain triggers; C3 must fire
immediately and is a plain `BEFORE` trigger. Written correctly:

```sql
-- C2 rewritten as a deferrable constraint trigger
CREATE CONSTRAINT TRIGGER trg_assert_publishable
  AFTER INSERT OR UPDATE ON content_item_version
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION fn_assert_publishable();

-- C4 rewritten as a deferrable constraint trigger
CREATE CONSTRAINT TRIGGER trg_assert_practice_evidence
  AFTER INSERT OR UPDATE ON practice
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION fn_assert_practice_evidence();

-- C3 stays a plain BEFORE trigger so an attempted mutation fails at the
-- statement, not at COMMIT
CREATE TRIGGER trg_block_mutation
  BEFORE UPDATE OR DELETE ON content_item_version
  FOR EACH ROW EXECUTE FUNCTION fn_block_mutation();
```

```text
A.7.1 Why this is the first bug a fresh implementer hits
      The pipeline imports a whole item in ONE transaction:
        version + joins  →  evidence_link rows  →  practice rows  →  COMMIT
      Declared as plain AFTER ROW triggers, C4 runs before evidence_link exists
      and fails every import; declared as BEFORE, a constraint trigger is
      illegal in Postgres. DEFERRABLE INITIALLY DEFERRED is the only correct
      shape, because the assertion is evaluated at COMMIT when the whole item is
      visible. Do not "simplify" it into a lint in `pipeline:check` and do not
      add `SET CONSTRAINTS ALL IMMEDIATE` anywhere.

A.7.2 Trigger order, if two triggers share a timing
      Postgres fires same-timing triggers in name order. `fn_block_mutation` and
      `fn_assert_publishable` have different timings (BEFORE vs AFTER), so they
      never contend; keep the `trg_block_` / `trg_assert_` prefixes so that stays
      true when a third trigger is added.

A.7.3 Both paths are tested in Phase 1, not Phase 4
      - INSERT a practice with no Level 1–4 evidence in a transaction that also
        inserts the link  → must succeed
      - INSERT a practice with no link at all                             → must
        fail at COMMIT, and the whole transaction must roll back
      - UPDATE a published version                                        → must
        fail at the statement
      - publish a version with no approved final_signoff                  → must
        fail at COMMIT
```

The functions above are the only form in which `fn_assert_publishable` and
`fn_assert_practice_evidence` appear; their trigger statements exist solely as
the `CONSTRAINT TRIGGER`s in A.7.1. A migration that also creates plain triggers
for them double-fires the assertions and must be rejected.

## A.8 Release bookkeeping

```sql
CREATE TABLE release (
  id                          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bundle_version              text NOT NULL UNIQUE,   -- '2026.10.31-1'
  schema_version              integer NOT NULL,
  content_hash                text NOT NULL,          -- sha256 over the canonical bundle
  url                         text NOT NULL,
  size_bytes                  bigint NOT NULL,
  item_count                  integer NOT NULL,
  evidence_link_count         integer NOT NULL,
  notes                       text,
  status                      text NOT NULL DEFAULT 'ready'
                              CHECK (status IN ('ready','active','retired')),
  min_supported_bundle_version text,
  created_at                  timestamptz NOT NULL DEFAULT now(),
  CHECK (size_bytes > 0 AND size_bytes <= 26214400)   -- §39: <= 25 MB
);
CREATE TABLE release_errata (
  release_id  uuid NOT NULL REFERENCES release(id) ON DELETE CASCADE,
  errata_id   uuid NOT NULL REFERENCES errata_entry(id) ON DELETE CASCADE,
  PRIMARY KEY (release_id, errata_id)
);
```

---

# Part B — Client IndexedDB

Database `lseerah`, created with `idb 8.0.4`. **Read-only against corpus
stores** — the client never mutates them (04_TRD §5.6). Object-store keys are
chosen so the three hot queries in `02_AppFlow.md` §7 each run off one index.

```text
store `bundle_meta`          keyPath 'id' (always 'active')
  { id, bundleVersion, schemaVersion, contentHash, sizeBytes,
    fetchedAt, itemIds: string[] }

store `items`                keyPath 'id' (= content_item slug)
  index 'byStatus',   keyPath 'status'
  index 'byBand',     keyPath 'bandCodes',       multiEntry
  index 'bySit',      keyPath 'situationCodes',  multiEntry
  index 'byTrait',    keyPath 'traitCodes',      multiEntry
  index 'byEvent',    keyPath 'eventSlugs',      multiEntry
  { id, kind, title, titleAr, know, understand, live, context, applicability,
    conditions, scholarlyNotes, bandCodes, situationCodes, traitCodes,
    eventSlugs, practiceIds, evidenceIds, practiceLevels, status,
    dateConfidence? }

store `practices`            keyPath 'id' (practice slug)
  { id, itemId, title, steps: string[], practiceLevel, levelSourceLabel,
    conditions, durationHint, effort, isProductRecommendation, derivationNote }

store `evidence`             keyPath 'id'  ('ev-' + slug hash)
  { id, itemId, level, kind, quoteAr, quoteEn, sourceWork, bookChapter,
    referenceNumber, grade, gradeSource, confirmedBy, attributionText }

store `events`               keyPath 'slug'
  index 'byOrder', keyPath 'orderIndex'
  { slug, title, periodCode, orderIndex, hijriYear?, hijriMonth?, hijriDay?,
    gregorianDate?, dateConfidence, locationName, context, significance }

store `taxonomy`             keyPath 'code'   (one store, `axis` discriminator)
  { code, axis: 'situation'|'time_band'|'trait'|'period', label, labelAr,
    family?, priority?, enabled? }

── the private part. These NEVER leave the device in V1. ──
store `practice_log`         keyPath 'id' (autoOut)
  index 'byLocalDate', keyPath 'localDate'
  index 'byPractice',  keyPath 'practiceId'
  { id, practiceId, itemId, localDate: 'YYYY-MM-DD',
    loggedAt: ISO, source: 'home_now'|'item'|'today' }

store `practice_commitment`  keyPath 'practiceId'
  { practiceId, itemId, committedAt, localDate, cancelledAt? }

store `user_labels`          keyPath 'id'
  { id, text, createdAt }        ← §28: labels are USER-TYPED words, never a
                                  computed adjective, never derived from counts

store `shown_history`        keyPath 'itemId'
  { itemId, lastShownLocalDate }   ← the 14-day rolling window, 02_AppFlow §5

store `settings`             keyPath 'key'
  cityCode, cityName, cityLat, cityLng, cityZone,       ← manually entered, no
                                                         geolocation (Principle 6)
  prayerConvention, bandPrefs[], theme, lang, dir,
  onboardingComplete, notificationOptIn, notificationTime

store `analytics_events`     keyPath 'id'
  index 'byLocalDate', keyPath 'localDate'
  { id, event, localDate, ts, ...per-event fields from 02_AppFlow §16 }
                                  ← 13 event names, device-local, export is
                                     user-triggered; no network path exists
```

```text
Hard rules for Part B
B1  no store other than the six private ones is ever written after bundle load
B2  the bundle write is ONE transaction into a staging database, then
    `meta.activeBundleVersion` flips (04_TRD §5.6)
B3  `data_erased` deletes the whole database, not the rows
B4  nothing in the private stores is sent anywhere; there is no code path that
    could send it, because the server exposes two GETs (04_TRD §6.1)
B5  `practice_log` stores a LOCAL calendar date string, never a UTC timestamp
    as the day key — the "4 of first 7 days" metric is a local-date count
```

---

# Part C — Retrieval Queries

The three shapes V1 actually runs. Written against the client index; the
authoring-DB equivalents are in `packages/db/src/publish.ts`.

```sql
-- C.1 situation results (02_AppFlow §7): published versions for one situation,
--     excluding retracted items, ordered by 02_AppFlow's match score
SELECT civ.id, civ.content_item_id, civ.title, is_.weight
FROM item_situation is_
JOIN content_item_version civ ON civ.id = is_.version_id
JOIN content_item     ci      ON ci.id  = civ.content_item_id
JOIN situation        s       ON s.id   = is_.situation_id
WHERE s.code = $1
  AND ci.current_version_id = civ.id
  AND civ.status IN ('published','corrected')
  AND NOT EXISTS (SELECT 1 FROM errata_entry e
                  WHERE e.content_item_slug = ci.slug
                    AND e.action = 'retracted'
                    AND e.version_number = civ.version_number)
ORDER BY is_.weight DESC, ci.slug
LIMIT 40;

-- C.2 daily candidates (02_AppFlow §5) — the historical_only exclusion of §8
--     rule 4 is HERE, in the query, not in the UI
SELECT ci.slug, tb.position
FROM item_time_band itb
JOIN time_band tb            ON tb.id = itb.time_band_id
JOIN content_item_version civ ON civ.id = itb.version_id
JOIN content_item ci         ON ci.id  = civ.content_item_id
WHERE tb.position = $1
  AND tb.enabled
  AND civ.status IN ('published','corrected')
  AND ci.current_version_id = civ.id
  AND NOT EXISTS (SELECT 1 FROM practice p
                  WHERE p.version_id = civ.id
                    AND p.practice_level = 'historical_only')
GROUP BY ci.slug, tb.position
ORDER BY ci.slug;

-- C.3 timeline (16 milestones, §11)
SELECT e.slug, e.title, p.code AS period_code, p.name AS period_name,
       e.order_index, e.date_confidence, e.hijri_year, e.hijri_month
FROM event e JOIN period p ON p.id = e.period_id
ORDER BY e.order_index;
```

`ci.current_version_id = civ.id` is the guard that makes "only the published
version is visible" true even if the partial-unique index C1 is somehow
violated. Keep it.

---

# Part D — Local Postgres for Development

Docker is not installed (04_TRD §2), so the dev database is a throwaway cluster.
`scripts/dev-cluster.sh` implements exactly this and nothing else:

```bash
export PATH="$HOME/postgresql/bin:$PATH"
initdb -D /tmp/lseerah-db -U admin --auth=trust
pg_ctl -D /tmp/lseerah-db -o "-p 55432 -k /tmp" -l /tmp/lseerah.log start
createdb -h 127.0.0.1 -p 55432 -U admin seerah_authoring
export DATABASE_URL="postgres://admin@127.0.0.1:55432/seerah_authoring?sslmode=disable"
```

Teardown: `pg_ctl -D /tmp/lseerah-db stop -m fast && rm -rf /tmp/lseerah-db`.

```text
D1  credentials are printed, never stored in a file (§40 §8.2)
D2  psql -c "A; B" runs A and B in ONE transaction; a CREATE DATABASE bundled
    with a CREATE ROLE rolls back when it errors. Split them or use createdb.
D3  to count the queries a request actually issues, set
    ALTER SYSTEM SET log_statement='all'; SELECT pg_reload_conf();
    and find the log via `lsof -p <postmaster pid> -d 0-4`. Log lines are
    "… LOG:  statement: …", NOT line-initial "statement:" — grep accordingly.
    Restore log_statement='none' afterwards; left on it writes tens of MB fast.
D4  tests that need a database use pglite 0.5.13 in-process with the SAME
    migrations; only the pipeline's acceptance run uses the real cluster.
```

---

# Part E — The Bundle Format

`packages/pipeline/src/bundle.ts` emits exactly one JSON document per release.
This is the wire contract between Part A and Part B; changing a field name here
means a client release, so the shape is versioned by `schemaVersion`.

```jsonc
{
  "schemaVersion": 1,
  "bundleVersion": "2026.10.31-1",
  "generatedAt": "2026-10-31T06:00:00Z",
  "contentHash": "sha256:…",
  "counts": { "items": 46, "practices": 61, "evidenceLinks": 118, "events": 16 },
  "taxonomy": {
    "situations": [ { "code": "anger", "label": "Anger", "labelAr": "الغضب", "v1": true } ],
    "timeBands":  [ { "position": "pre_fajr", "label": "Before Fajr", "startsAt": "fajr",
                      "endsAt": "sunrise", "priority": 1, "enabled": true } ],
    "traits":     [ { "code": "self-control", "label": "Self-control" } ],
    "periods":    [ { "code": "early-makkah", "name": "Early Makkah", "orderIndex": 1 } ]
  },
  "events":    [ { "slug": "hijrah-to-madinah", "title": "…", "periodCode": "hijrah",
                   "orderIndex": 7, "dateConfidence": "disputed",
                   "hijriYear": null, "context": "…", "significance": "…" } ],
  "items":     [ { "id": "anger-pause-before-responding", "kind": "situation_response",
                   "status": "published", "title": "…", "titleAr": null,
                   "know": "…", "understand": "…", "live": "…",
                   "context": null, "applicability": "…", "conditions": null,
                   "scholarlyNotes": "…",
                   "bandCodes": ["morning"], "situationCodes": ["anger"],
                   "traitCodes": ["self-control"], "eventSlugs": ["ifki"],
                   "practiceIds": ["pause-before-responding"],
                   "evidenceIds": ["ev-3fa2…"], "versionNumber": 2 } ],
  "practices": [ { "id": "pause-before-responding", "itemId": "anger-pause-…",
                   "title": "…", "steps": ["…"], "practiceLevel": "adab",
                   "levelSourceLabel": null, "conditions": null,
                   "durationHint": "under a minute", "effort": "low",
                   "isProductRecommendation": false, "derivationNote": null } ],
  "evidence":  [ { "id": "ev-3fa2…", "itemId": "anger-pause-…", "level": "l2_sahih_hadith",
                   "kind": "narration", "quoteAr": "…", "quoteEn": "…",
                   "sourceWork": "Sahih al-Bukhari", "bookChapter": "Book 78",
                   "referenceNumber": "6116 (Baqi)", "grade": "sahih",
                   "gradeSource": "…", "confirmedBy": "…",
                   "attributionText": "…" } ]
}
```

```text
E1  every string a Level 1–5 slot holds MUST have a matching entry in
    `evidence`, checked by pipeline check I8 (04_TRD §7) before emit
E2  `quoteAr` is copied verbatim from `narration.text_ara`; the golden-text test
    compares them byte-for-byte
E3  `counts` are asserted against the DB row counts at build time — a bundle
    whose counts disagree with its arrays is corrupt, and the client refuses it
E4  no field in this document may contain a generated string (is_generated is
    structural in A.5 and re-checked here)
```

---

# Part F — Deferred: Auth, Sync and Row-Level Security

**This part is not implemented in V1.** It is written down so that V2 does not
invent a data model under pressure, and so that no agent adds a `user_id` "while
we're here". The deviation from the original Phase 1 framing ("DB & Auth") is
argued in `06_Plan.md` §Phase 1 and rests on §30 ("sign-in is optional and only
needed for sync") plus §35.

## F.1 Why there is no RLS in V1

```text
Row-Level Security protects rows from each other between authenticated tenants.
In V1 there is no authenticated tenant, no server-side row that belongs to a
user, and no write path from a client at all (04_TRD §6.1: two GETs). Adding RLS
now means adding an auth system in order to protect a policy on tables that do
not yet store anything. It would be a large, untested, high-risk surface built
for a requirement that does not exist yet.
The V1 privacy posture is stronger precisely because it is simpler: the data
that §35 classifies as sensitive never reaches a server.
The hosted database being Supabase does not change this paragraph. Supabase Auth
is switched off in V1 (`04_TRD` §3.7), so there is no `auth.users` to join to and
no JWT claim for a policy to read. If V2 adopts Supabase Auth instead of the
argon2id/opaque-token design above, that is a decision the owner makes explicitly —
it replaces F.2 and F.3 wholesale, including the cookie and session shape, and is
not something to arrive at by discovering the tables were already there.
```

## F.2 Tables V2 adds (shape locked now, DDL deferred)

```sql
-- V2 only. Migration 0011 begins with CREATE EXTENSION IF NOT EXISTS citext;
-- Part A uses no extension, which is why nothing in V1 needs superuser access.
app_user(id uuid pk, email citext unique not null, created_at, deleted_at,
         export_requested_at)
device(id uuid pk, app_user_id fk, created_at, last_seen_at, revoked_at)
session(id uuid pk, app_user_id fk not null, token_hash text not null unique,
        device_id fk, created_at, expires_at, revoked_at)
practice_log_server(id uuid pk, app_user_id fk, practice_slug text, item_slug text,
                    local_date date, source text, synced_from_device_id fk,
                    conflict_state text)
user_label(id uuid pk, app_user_id fk, text text, created_at)   -- §28: still user-typed
city(id uuid pk, app_user_id fk, name, lat, lng, zone)          -- class C (§35)
```

## F.3 Auth flow (V2, decided now so the client can leave seams in place)

```text
credential   email + password, argon2id (memory 19 MiB, iters 2, par 1)
session      opaque 256-bit token; ONLY its sha256 hash is stored
             cookie: HttpOnly, Secure, SameSite=Strict, Path=/, 30-day rolling
             NO JWT, NO token in localStorage, NO bearer token in JS
CSRF         SameSite=Strict plus a per-session double-submit token on every
             non-GET (there are no non-GETs in V1, which is another reason V1
             needs no CSRF layer)
rate limit   per-IP and per-account, lockout with backoff; verify without
             revealing whether the address is registered
reset        single-use token, 15-minute expiry, hashes stored, old sessions
             revoked on use
2FA          reserved column, not built in V2
deletion     DELETE /v1/me hard-deletes every class B/C row for the account and
             leaves a tombstone for the erasure audit (§35 rule 7)
export       GET /v1/me/export returns the JSON of all rows above; this is the
             path the V1 "export my counts" button already anticipates
             (02_AppFlow §16) so the client contract does not change
```

## F.4 RLS policy sketch (V2)

```sql
ALTER TABLE practice_log_server ENABLE ROW LEVEL SECURITY;
ALTER TABLE practice_log_server FORCE  ROW LEVEL SECURITY;   -- forces even for the owner

CREATE POLICY practice_log_owner ON practice_log_server
  AS PERMISSIVE FOR ALL TO authenticated
  USING (app_user_id = current_setting('lseerah.user_id')::uuid)
  WITH CHECK (app_user_id = current_setting('lseerah.user_id')::uuid);
-- authenticated role: NO BYPASSRLS. The app role sets the GUC per transaction
-- inside the sync endpoint and never trusts a client-supplied user id.
-- Content tables (Part A) stay owned by a separate `authoring` role with no
-- SELECT grant to `authenticated`, so a compromised user session cannot read
-- unreleased drafts — the governance pipeline's confidentiality depends on this
-- split more than on any policy.
```

---

## Migration order

```text
0000_enums                 §A.1 — must be first; every later table uses them
0001_licence_grade_source  §A.2
0002_sources               quran_reference, hadith_collection, narration, seerah_report
0003_taxonomy              period, time_band(+enabled), situation, character_trait, event
0004_items                 content_item, content_item_version, + index C1
0005_evidence              evidence_link
0006_joins                 item_situation, item_time_band, item_trait, item_event
0007_practice              practice, practice_step, practice_evidence_link
0008_governance            review_record, errata_entry
0009_triggers              fn_* + C2/C3/C4 exactly as A.7.1 declares them
                           (C1 is not here — it shipped in 0004)
0010_release               release, release_errata
```

One migration per commit, each applied against pglite in tests and against the
throwaway cluster in the acceptance run. Never regenerate a committed
migration — add the next one.

**What these files may not contain, now that one target is managed Postgres**
(`04_TRD` §3.7). The corpus database is hosted by a third party, and the
connection role there is not the `initdb` superuser this schema was written
against:

```text
no  CREATE ROLE / ALTER ROLE / DROP ROLE, and no GRANT or REVOKE touching the
    platform's own roles. Their names are read from `pg_roles` by 06_Plan 0.8 and
    written into 04_TRD §3.7 rather than listed here from memory — the point is the
    rule: a migration may not name a role it did not create
no  writes to the schemas the platform owns (`auth`, `storage`, `realtime` and
    friends, all recorded by 06_Plan 0.8) — its own migrations will fight anything
    placed in them
no  CREATE EXTENSION — this schema needs none. `gen_random_uuid()` is core since
    Postgres 13 and is what A.0 uses for rows with no natural key, so no pgcrypto
    grant is required on the host (04_TRD §3.7 measures the version anyway)
no  superuser-only settings (ALTER SYSTEM, CREATE PUBLICATION)
```

Roles and privileges are therefore a *deployment-time* concern owned by the
platform, not schema state. That is a real change from Part D, whose throwaway
cluster does `CREATE ROLE … LOGIN PASSWORD` inside its recipe: the cluster stays
the test database precisely because it can do that, and `06_Plan` 0.8 measures
`rolsuper`/`rolcreaterole` on the hosted connection instead of assuming either
environment behaves like the other.
