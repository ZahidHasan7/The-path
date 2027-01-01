import { pgEnum } from 'drizzle-orm/pg-core';

// 05_Schema §A.1 — the only place an enum value is written in TypeScript (06_Plan 1.1).
// The database types come from migrations/0000_enums.sql; these definitions mirror them
// so drizzle queries and the migration cannot drift apart in value or order.

export const contentStatusValues = [
  'draft',
  'in_review',
  'approved',
  'published',
  'corrected',
  'retired',
  'rejected',
] as const;
export const contentStatus = pgEnum('content_status', contentStatusValues);

export const evidenceLevelValues = [
  'l1_quran',
  'l2_sahih_hadith',
  'l3_graded_hadith',
  'l4_seerah_report',
  'l5_scholarly',
  'l6_product',
] as const;
export const evidenceLevel = pgEnum('evidence_level', evidenceLevelValues);

export const evidenceKindValues = ['quran', 'narration', 'seerah_report'] as const;
export const evidenceKind = pgEnum('evidence_kind', evidenceKindValues);

// Closed enum: exactly §8's eight values. Adding a ninth is a spec change.
export const practiceLevelValues = [
  'fard',
  'sunnah_muakkadah',
  'sunnah_ghayr_muakkadah',
  'mustahabb',
  'mubah',
  'adab',
  'historical_only',
  'contextual',
] as const;
export const practiceLevel = pgEnum('practice_level', practiceLevelValues);

// 'unknown' is valid and expected (§6 invariant 5, §12).
export const dateConfidenceValues = ['exact', 'approximate', 'disputed', 'unknown'] as const;
export const dateConfidence = pgEnum('date_confidence', dateConfidenceValues);

export const reviewStageValues = [
  'content_check',
  'evidence_check',
  'grading_check',
  'final_signoff',
] as const;
export const reviewStage = pgEnum('review_stage', reviewStageValues);

export const reviewDecisionValues = ['approved', 'rejected', 'needs_changes'] as const;
export const reviewDecision = pgEnum('review_decision', reviewDecisionValues);

export const errataActionValues = ['corrected', 'retracted'] as const;
export const errataAction = pgEnum('errata_action', errataActionValues);

export const bandPositionValues = [
  'pre_fajr',
  'between_fajr_sunrise',
  'morning',
  'midday',
  'afternoon',
  'between_asr_maghrib',
  'evening',
  'night',
] as const;
export const bandPosition = pgEnum('band_position', bandPositionValues);
