import { z } from 'zod';
import { CAPABILITIES } from '@/lib/rbac/presets';

const invitableRoles = [
  'admin',
  'case_worker',
  'field_worker',
  'volunteer_coordinator',
  'inventory_manager',
  'viewer',
] as const;

export const createOrgSchema = z.object({
  name: z.string().trim().min(2, 'Organization name must be at least 2 characters').max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug can contain lowercase letters, numbers, and hyphens')
    .min(2, 'Slug must be at least 2 characters')
    .max(64, 'Slug cannot exceed 64 characters'),
  description: z.string().trim().max(500).optional(),
  contactEmail: z.string().trim().email('Enter a valid contact email').optional().or(z.literal('')),
  country: z.string().trim().max(80).optional(),
});

export const updateOrgSettingsSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).optional(),
  contactEmail: z.string().trim().email().optional().or(z.literal('')),
  contactPhone: z.string().trim().max(40).optional(),
  country: z.string().trim().max(80).optional(),
});

export const inviteMemberSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  role: z.enum(invitableRoles),
  grantedCapabilities: z.array(z.enum(CAPABILITIES)).default([]),
});

export const updateMemberSchema = z.object({
  membershipId: z.string().uuid(),
  role: z.enum(['owner', ...invitableRoles] as const),
  status: z.enum(['active', 'suspended']),
  grantedCapabilities: z.array(z.enum(CAPABILITIES)).default([]),
  revokedCapabilities: z.array(z.enum(CAPABILITIES)).default([]),
});
