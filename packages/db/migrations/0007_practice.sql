-- 05_Schema §A.6 — practice, practice_step, practice_evidence_link.
-- 06_Plan 1.7. The §8 rules are CHECKs so the database enforces them.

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
