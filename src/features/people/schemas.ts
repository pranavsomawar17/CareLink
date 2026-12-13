import { z } from 'zod';

const optionalYear = z
  .union([z.coerce.number().int().min(1900).max(2100), z.literal('')])
  .optional()
  .transform((val) => (val === '' || val === undefined ? null : val));

export const createPersonSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(140),
  preferredName: z.string().trim().max(80).optional(),
  phone: z.string().trim().max(40).optional(),
  email: z.string().trim().email('Enter a valid email').optional().or(z.literal('')),
  generalArea: z.string().trim().max(120).default(''),
  birthYear: optionalYear,
  gender: z.string().trim().max(40).optional(),
  assignedWorkerId: z.string().uuid().optional().or(z.literal('')),
  notes: z.string().trim().max(2000).optional(),
  confirmDuplicate: z.boolean().default(false),
});

export const updatePersonSchema = createPersonSchema.extend({
  personId: z.string().uuid(),
});
