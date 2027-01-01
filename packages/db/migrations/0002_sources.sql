-- 05_Schema §A.3 — primary evidence sources (Level 1, 2, 3, 4).
-- 06_Plan 1.2. UNIQUE NULLS NOT DISTINCT needs Postgres 15+.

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
