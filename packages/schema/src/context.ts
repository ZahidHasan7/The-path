import { z } from 'zod';
import { bandPositionSchema } from './taxonomy';

// 04_TRD §5.1 — the ContextVector is the pure, deterministic output of the
// context engine (local clock + timezone + declared city + taxonomy).
// No location permission, no inference (§10, §29).

export const contextVectorSchema = z.strictObject({
  timeBand: bandPositionSchema,
  hijriDate: z.string().min(1),
  weekday: z.string().min(1),
  activeBandPriority: z.number().int().min(1).max(8),
});

export type ContextVector = z.infer<typeof contextVectorSchema>;
