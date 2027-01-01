-- 05_Schema §A.6 — content_item_version ──M:N── evidence sources, via evidence_link.
-- 06_Plan 1.5.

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
