import { z } from 'zod';

export const createTaskSchema = z.object({
  caseId: z.string().uuid().optional().or(z.literal('')),
  title: z.string().trim().min(2, 'Task title is required').max(160),
  description: z.string().trim().max(1000).optional(),
  dueAt: z.string().optional().or(z.literal('')),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
  assignedTo: z.string().uuid().optional().or(z.literal('')),
});

export const updateTaskStatusSchema = z.object({
  taskId: z.string().uuid(),
  status: z.enum(['todo', 'in_progress', 'done', 'cancelled']),
});
