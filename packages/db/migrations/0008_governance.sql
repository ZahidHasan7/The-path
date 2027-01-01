-- 05_Schema §A.7 — review_record and errata_entry.
-- 06_Plan 1.8. C2/C3/C4 functions and triggers ship in 0009_triggers.sql.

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
