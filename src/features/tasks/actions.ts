'use server';

import { revalidatePath } from 'next/cache';
import { actionFailure, actionSuccess, type ActionResult } from '@/lib/action-result';
import { recordAuditEvent } from '@/lib/audit/log-audit';
import { authorizeOrgAction } from '@/lib/org/resolve-org-context';
import { createTaskSchema, updateTaskStatusSchema } from '@/features/tasks/schemas';

export async function createTaskAction(
  slug: string,
  _prevState: ActionResult<{ id: string }> | null,
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  const auth = await authorizeOrgAction(slug, 'cases:write');
  if (!auth.ok) return actionFailure(auth.error);

  const parsed = createTaskSchema.safeParse({
    caseId: formData.get('caseId') || '',
    title: formData.get('title'),
    description: formData.get('description') || undefined,
    dueAt: formData.get('dueAt') || '',
    priority: formData.get('priority') || 'medium',
    assignedTo: formData.get('assignedTo') || '',
  });

  if (!parsed.success) {
    return actionFailure('Invalid task details.', parsed.error.flatten().fieldErrors);
  }

  const { data: task, error } = await auth.supabase
    .from('case_tasks')
    .insert({
      organization_id: auth.ctx.organization.id,
      case_id: parsed.data.caseId || null,
      title: parsed.data.title,
      description: parsed.data.description ?? null,
      due_at: parsed.data.dueAt ? new Date(parsed.data.dueAt).toISOString() : null,
      priority: parsed.data.priority,
      assigned_to: parsed.data.assignedTo || auth.ctx.user.id,
      created_by: auth.ctx.user.id,
    })
    .select('id')
    .single();

  if (error || !task) {
    return actionFailure(error?.message ?? 'Failed to create task.');
  }

  await recordAuditEvent(auth.supabase, {
    organizationId: auth.ctx.organization.id,
    actorId: auth.ctx.user.id,
    action: 'task.created',
    entityType: 'case_task',
    entityId: task.id,
    metadata: { title: parsed.data.title, case_id: parsed.data.caseId || null },
  });

  revalidatePath(`/org/${slug}/tasks`);
  if (parsed.data.caseId) {
    revalidatePath(`/org/${slug}/cases/${parsed.data.caseId}`);
  }
  return actionSuccess({ id: task.id }, 'Task created.');
}

export async function updateTaskStatusAction(
  slug: string,
  _prevState: ActionResult<{ updated: boolean }> | null,
  formData: FormData,
): Promise<ActionResult<{ updated: boolean }>> {
  const auth = await authorizeOrgAction(slug, 'cases:write');
  if (!auth.ok) return actionFailure(auth.error);

  const parsed = updateTaskStatusSchema.safeParse({
    taskId: formData.get('taskId'),
    status: formData.get('status'),
  });

  if (!parsed.success) {
    return actionFailure('Invalid task update.');
  }

  const completedAt = parsed.data.status === 'done' ? new Date().toISOString() : null;

  const { data: updated, error } = await auth.supabase
    .from('case_tasks')
    .update({
      status: parsed.data.status,
      completed_at: completedAt,
    })
    .eq('id', parsed.data.taskId)
    .eq('organization_id', auth.ctx.organization.id)
    .select('id, case_id, status')
    .maybeSingle();

  if (error || !updated) {
    return actionFailure(error?.message ?? 'Task not found.');
  }

  await recordAuditEvent(auth.supabase, {
    organizationId: auth.ctx.organization.id,
    actorId: auth.ctx.user.id,
    action: 'task.status_updated',
    entityType: 'case_task',
    entityId: updated.id,
    metadata: { status: updated.status },
  });

  revalidatePath(`/org/${slug}/tasks`);
  if (updated.case_id) {
    revalidatePath(`/org/${slug}/cases/${updated.case_id}`);
  }
  return actionSuccess({ updated: true }, 'Task updated.');
}
