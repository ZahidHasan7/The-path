-- 05_Schema §A.5 — content items and their versions, plus §A.7 C1.
-- 06_Plan 1.4. C1 ships here, not in 0009: it is an index on content_item_version
-- and needs no other table.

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

-- C1  a version may have at most one published row per item  (§6 invariant 4)
CREATE UNIQUE INDEX uq_one_published
  ON content_item_version (content_item_id)
  WHERE status IN ('published','corrected');
