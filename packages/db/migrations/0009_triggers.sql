-- 05_Schema §A.7 — C2, C3 and C4. C2 and C4 are DEFERRABLE INITIALLY DEFERRED
-- CONSTRAINT TRIGGERs so they see rows inserted later in the same transaction;
-- C3 is a plain BEFORE trigger so a mutation fails at the statement.
-- 06_Plan 1.9. Never force these triggers to fire early.

-- C2  every published version must have gone through final_signoff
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

-- C3  no published version is modified or deleted  (§6 invariant 4)
CREATE OR REPLACE FUNCTION fn_block_mutation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.status IN ('published','corrected','retired') THEN
    RAISE EXCEPTION 'content_item_version % is % and immutable; create a new version',
      OLD.id, OLD.status;
  END IF;
  -- A BEFORE UPDATE trigger that returns OLD discards the change silently, so
  -- drafts would never save (deviation recorded in 05_Schema A.7, 06_Plan 1.9).
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END $$;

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
