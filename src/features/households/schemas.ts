import { z } from 'zod';

const optionalCoord = z
  .union([z.coerce.number().min(-180).max(180), z.literal('')])
  .optional()
  .transform((val) => (val === '' || val === undefined ? null : val));

export const createHouseholdSchema = z.object({
  displayName: z.string().trim().min(2, 'Household name is required').max(140),
  generalArea: z.string().trim().min(1, 'General area is required').max(120),
  exactAddress: z.string().trim().max(300).optional(),
  approxLat: optionalCoord,
  approxLng: optionalCoord,
  notes: z.string().trim().max(2000).optional(),
});

export const addHouseholdMemberSchema = z.object({
  householdId: z.string().uuid(),
  personId: z.string().uuid('Select a person'),
  relationship: z.enum(['head', 'spouse', 'child', 'dependent', 'relative', 'other']),
  isPrimaryContact: z.boolean().default(false),
});
