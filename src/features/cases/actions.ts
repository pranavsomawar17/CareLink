'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { actionFailure, actionSuccess, type ActionResult } from '@/lib/action-result';
import { recordAuditEvent } from '@/lib/audit/log-audit';
import { authorizeOrgAction } from '@/lib/org/resolve-org-context';
import {
  addCaseNoteSchema,
  closeCaseSchema,
  createCaseSchema,
  reopenCaseSchema,
  updateCaseStatusSchema,
} from '@/features/cases/schemas';

export async function createCaseAction(
  slug: string,
  _prevState: ActionResult<{ id: string }> | null,
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  const auth = await authorizeOrgAction(slug, 'cases:write');
  if (!auth.ok) return actionFailure(auth.error);

  const parsed = createCaseSchema.safeParse({
    title: formData.get('title'),
    caseType: formData.get('caseType'),
    description: formData.get('description') || undefined,
    householdId: formData.get('householdId') || '',
    personId: formData.get('personId') || '',
    assignedWorkerId: formData.get('assignedWorkerId') || '',
    priority: formData.get('priority') || 'medium',
  });

  if (!parsed.success) {
    return actionFailure('Please check the case fields.', parsed.error.flatten().fieldErrors);
  }

  const assignedWorker =
    parsed.data.assignedWorkerId && auth.ctx.capabilities.has('cases:assign')
      ? parsed.data.assignedWorkerId
      : auth.ctx.user.id;

  const { data: created, error } = await auth.supabase
    .from('cases')
    .insert({
      organization_id: auth.ctx.organization.id,
      title: parsed.data.title,
      case_type: parsed.data.caseType,
      description: parsed.data.description ?? null,
      household_id: parsed.data.householdId || null,
      person_id: parsed.data.personId || null,
      assigned_worker_id: assignedWorker,
      priority: parsed.data.priority,
      status: 'new',
      created_by: auth.ctx.user.id,
    })
    .select('id, case_number')
    .single();

  if (error || !created) {
    return actionFailure(error?.message ?? 'Failed to open case.');
  }

  await recordAuditEvent(auth.supabase, {
    organizationId: auth.ctx.organization.id,
    actorId: auth.ctx.user.id,
    action: 'case.created',
    entityType: 'case',
    entityId: created.id,
    metadata: { case_number: created.case_number, priority: parsed.data.priority },
  });

  revalidatePath(`/org/${slug}/cases`);
  redirect(`/org/${slug}/cases/${created.id}`);
}

export async function updateCaseAction(
  slug: string,
  _prevState: ActionResult<{ updated: boolean }> | null,
  formData: FormData,
): Promise<ActionResult<{ updated: boolean }>> {
  const auth = await authorizeOrgAction(slug, 'cases:write');
  if (!auth.ok) return actionFailure(auth.error);

  const parsed = updateCaseStatusSchema.safeParse({
    caseId: formData.get('caseId'),
    status: formData.get('status'),
    priority: formData.get('priority'),
    assignedWorkerId: formData.get('assignedWorkerId') || '',
    expectedVersion: formData.get('expectedVersion'),
  });

  if (!parsed.success) {
    return actionFailure('Invalid case update.');
  }

  const updatePayload: {
    status: 'new' | 'assessment' | 'active' | 'waiting' | 'resolved';
    priority: 'low' | 'medium' | 'high' | 'urgent';
    version: number;
    assigned_worker_id?: string | null;
  } = {
    status: parsed.data.status,
    priority: parsed.data.priority,
    version: parsed.data.expectedVersion + 1,
  };

  if (auth.ctx.capabilities.has('cases:assign')) {
    updatePayload.assigned_worker_id = parsed.data.assignedWorkerId || null;
  }

  const { data: updated, error } = await auth.supabase
    .from('cases')
    .update(updatePayload)
    .eq('id', parsed.data.caseId)
    .eq('organization_id', auth.ctx.organization.id)
    .eq('version', parsed.data.expectedVersion)
    .neq('status', 'closed')
    .select('id, case_number, status, priority')
    .maybeSingle();

  if (error) {
    return actionFailure(error.message);
  }

  if (!updated) {
    return actionFailure(
      'Case could not be updated because it was closed or modified by another user. Refresh and retry.',
    );
  }

  await recordAuditEvent(auth.supabase, {
    organizationId: auth.ctx.organization.id,
    actorId: auth.ctx.user.id,
    action: 'case.updated',
    entityType: 'case',
    entityId: updated.id,
    metadata: {
      case_number: updated.case_number,
      status: updated.status,
      priority: updated.priority,
    },
  });

  revalidatePath(`/org/${slug}/cases/${updated.id}`);
  revalidatePath(`/org/${slug}/cases`);
  return actionSuccess({ updated: true }, 'Case updated.');
}

export async function addCaseNoteAction(
  slug: string,
  _prevState: ActionResult<{ id: string }> | null,
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  const auth = await authorizeOrgAction(slug, 'cases:write');
  if (!auth.ok) return actionFailure(auth.error);

  const parsed = addCaseNoteSchema.safeParse({
    caseId: formData.get('caseId'),
    body: formData.get('body'),
    isInternal: formData.get('isInternal') !== 'false',
    idempotencyKey: formData.get('idempotencyKey') || undefined,
  });

  if (!parsed.success) {
    return actionFailure('Note text is required.', parsed.error.flatten().fieldErrors);
  }

  const { data: note, error } = await auth.supabase
    .from('case_notes')
    .insert({
      organization_id: auth.ctx.organization.id,
      case_id: parsed.data.caseId,
      author_id: auth.ctx.user.id,
      body: parsed.data.body,
      is_internal: parsed.data.isInternal,
      idempotency_key: parsed.data.idempotencyKey ?? null,
    })
    .select('id')
    .single();

  if (error || !note) {
    return actionFailure(error?.message ?? 'Failed to save case note.');
  }

  await recordAuditEvent(auth.supabase, {
    organizationId: auth.ctx.organization.id,
    actorId: auth.ctx.user.id,
    action: 'case.note_added',
    entityType: 'case',
    entityId: parsed.data.caseId,
    metadata: { note_id: note.id },
  });

  revalidatePath(`/org/${slug}/cases/${parsed.data.caseId}`);
  return actionSuccess({ id: note.id }, 'Note added.');
}

export async function closeCaseAction(
  slug: string,
  _prevState: ActionResult<{ closed: boolean }> | null,
  formData: FormData,
): Promise<ActionResult<{ closed: boolean }>> {
  const auth = await authorizeOrgAction(slug, 'cases:close');
  if (!auth.ok) return actionFailure(auth.error);

  const parsed = closeCaseSchema.safeParse({
    caseId: formData.get('caseId'),
    reason: formData.get('reason'),
    expectedVersion: formData.get('expectedVersion'),
  });

  if (!parsed.success) {
    return actionFailure('Provide a valid closure reason.', parsed.error.flatten().fieldErrors);
  }

  const { error } = await auth.supabase.rpc('close_case_with_audit', {
    p_org_id: auth.ctx.organization.id,
    p_case_id: parsed.data.caseId,
    p_reason: parsed.data.reason,
    p_expected_version: parsed.data.expectedVersion,
  });

  if (error) {
    return actionFailure(error.message);
  }

  revalidatePath(`/org/${slug}/cases/${parsed.data.caseId}`);
  revalidatePath(`/org/${slug}/cases`);
  return actionSuccess({ closed: true }, 'Case closed and recorded in audit log.');
}

export async function reopenCaseAction(
  slug: string,
  _prevState: ActionResult<{ reopened: boolean }> | null,
  formData: FormData,
): Promise<ActionResult<{ reopened: boolean }>> {
  const auth = await authorizeOrgAction(slug, 'cases:assign');
  if (!auth.ok) return actionFailure(auth.error);

  const parsed = reopenCaseSchema.safeParse({
    caseId: formData.get('caseId'),
    reason: formData.get('reason'),
    expectedVersion: formData.get('expectedVersion'),
  });

  if (!parsed.success) {
    return actionFailure('Provide a reason to reopen.', parsed.error.flatten().fieldErrors);
  }

  const { error } = await auth.supabase.rpc('reopen_case_with_audit', {
    p_org_id: auth.ctx.organization.id,
    p_case_id: parsed.data.caseId,
    p_reason: parsed.data.reason,
    p_expected_version: parsed.data.expectedVersion,
  });

  if (error) {
    return actionFailure(error.message);
  }

  revalidatePath(`/org/${slug}/cases/${parsed.data.caseId}`);
  revalidatePath(`/org/${slug}/cases`);
  return actionSuccess({ reopened: true }, 'Case reopened.');
}
