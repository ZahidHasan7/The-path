-- 05_Schema §A.6 — the four M:N join tables, each indexed from both sides.
-- 06_Plan 1.6.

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
