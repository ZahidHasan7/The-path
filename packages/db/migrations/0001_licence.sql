-- 05_Schema §A.2 — licence and source registry (must exist before any religious text).
-- 06_Plan 1.2. Never regenerate a committed migration; add the next one.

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
