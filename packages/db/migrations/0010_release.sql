-- 05_Schema §A.8 — release bookkeeping.
-- 06_Plan 1.8. Sort order puts this after 0009_triggers.sql once 1.9 lands.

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
