-- 05_Schema §A.1 — must be first; every later table uses these types.
-- 06_Plan 1.1. Never regenerate a committed migration; add the next one.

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
