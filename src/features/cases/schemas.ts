import { z } from 'zod';

export const CASE_STATUSES = [
  'new',
  'assessment',
  'active',
  'waiting',
  'resolved',
  'closed',
] as const;

export const CASE_PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;

export const createCaseSchema = z
  .object({
    title: z.string().trim().min(2, 'Case title is required').max(160),
    caseType: z.string().trim().min(2, 'Case type is required').max(80),
    description: z.string().trim().max(4000).optional(),
    householdId: z.string().uuid().optional().or(z.literal('')),
    personId: z.string().uuid().optional().or(z.literal('')),
    assignedWorkerId: z.string().uuid().optional().or(z.literal('')),
    priority: z.enum(CASE_PRIORITIES).default('medium'),
  })
  .refine((data) => Boolean(data.householdId || data.personId), {
    message: 'Select either a person or a household for this case.',
    path: ['personId'],
  });

export const updateCaseStatusSchema = z.object({
  caseId: z.string().uuid(),
  status: z.enum(['new', 'assessment', 'active', 'waiting', 'resolved']),
  priority: z.enum(CASE_PRIORITIES),
  assignedWorkerId: z.string().uuid().optional().or(z.literal('')),
  expectedVersion: z.coerce.number().int().min(1),
});

export const addCaseNoteSchema = z.object({
  caseId: z.string().uuid(),
  body: z.string().trim().min(1, 'Note cannot be empty').max(4000),
  isInternal: z.boolean().default(true),
  idempotencyKey: z.string().max(120).optional(),
});

export const closeCaseSchema = z.object({
  caseId: z.string().uuid(),
  reason: z.string().trim().min(3, 'Provide a closure reason (at least 3 characters)').max(1000),
  expectedVersion: z.coerce.number().int().min(1),
});

export const reopenCaseSchema = z.object({
  caseId: z.string().uuid(),
  reason: z.string().trim().min(3, 'Provide a reason for reopening (at least 3 characters)').max(1000),
  expectedVersion: z.coerce.number().int().min(1),
});
