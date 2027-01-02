import { z } from 'zod';

// 05_Schema §A.4 — the axes of §3's TIME × SITUATION × CHARACTER.
// One zod definition for each entity; strictObject rejects unknown keys (04_TRD §8.3).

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
export const bandPositionSchema = z.enum(bandPositionValues);

export const dateConfidenceValues = ['exact', 'approximate', 'disputed', 'unknown'] as const;
export const dateConfidenceSchema = z.enum(dateConfidenceValues);

// 05_Schema A.0 — [a-z0-9][a-z0-9-]{1,63}
export const slugSchema = z.string().regex(/^[a-z0-9][a-z0-9-]{1,63}$/);

export const periodSchema = z.strictObject({
  id: z.uuid().optional(),
  code: z.string().min(1),
  name: z.string().min(1),
  description: z.string().nullable(),
  hijriStart: z.string().nullable(),
  hijriEnd: z.string().nullable(),
  orderIndex: z.number().int(),
});

export const timeBandSchema = z.strictObject({
  id: z.uuid().optional(),
  position: bandPositionSchema,
  label: z.string().min(1),
  labelAr: z.string().nullable(),
  startsAt: z.string().min(1),
  endsAt: z.string().min(1),
  priority: z.number().int().min(1).max(8),
});

export const timeBandEnabledSchema = z.strictObject({
  bandId: z.uuid(),
  enabled: z.boolean().optional(),
});

export const situationSchema = z.strictObject({
  id: z.uuid().optional(),
  code: z.string().min(1),
  label: z.string().min(1),
  labelAr: z.string().nullable(),
  family: z.string().min(1),
  description: z.string().nullable(),
  sort: z.number().int().optional(),
  v1: z.boolean().optional(),
});

export const characterTraitSchema = z.strictObject({
  id: z.uuid().optional(),
  code: z.string().min(1),
  label: z.string().min(1),
  labelAr: z.string().nullable(),
  description: z.string().nullable(),
});

export const eventSchema = z
  .strictObject({
    id: z.uuid().optional(),
    slug: slugSchema,
    title: z.string().min(1),
    periodId: z.uuid(),
    orderIndex: z.number().int(),
    hijriYear: z.number().int().nullable(),
    hijriMonth: z.number().int().min(1).max(12).nullable(),
    hijriDay: z.number().int().min(1).max(30).nullable(),
    gregorianDate: z.iso.date().nullable(),
    dateConfidence: dateConfidenceSchema,
    locationName: z.string().nullable(),
    context: z.string().nullable(),
    significance: z.string().nullable(),
  })
  .superRefine((e, ctx) => {
    if (e.dateConfidence === 'exact' && e.hijriYear === null && e.gregorianDate === null) {
      ctx.addIssue({
        code: 'custom',
        path: ['dateConfidence'],
        message: 'an "exact" event must carry hijriYear or gregorianDate',
      });
    }
  });

export type Period = z.infer<typeof periodSchema>;
export type TimeBand = z.infer<typeof timeBandSchema>;
export type TimeBandEnabled = z.infer<typeof timeBandEnabledSchema>;
export type Situation = z.infer<typeof situationSchema>;
export type CharacterTrait = z.infer<typeof characterTraitSchema>;
export type Event = z.infer<typeof eventSchema>;
export type BandPosition = z.infer<typeof bandPositionSchema>;
export type DateConfidence = z.infer<typeof dateConfidenceSchema>;
