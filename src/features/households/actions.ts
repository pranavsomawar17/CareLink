'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { actionFailure, actionSuccess, type ActionResult } from '@/lib/action-result';
import { recordAuditEvent } from '@/lib/audit/log-audit';
import { authorizeOrgAction } from '@/lib/org/resolve-org-context';
import { roundApproximateCoord } from '@/lib/utils';
import {
  addHouseholdMemberSchema,
  createHouseholdSchema,
} from '@/features/households/schemas';

export async function createHouseholdAction(
  slug: string,
  _prevState: ActionResult<{ id: string }> | null,
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  const auth = await authorizeOrgAction(slug, 'people:write');
  if (!auth.ok) return actionFailure(auth.error);

  const parsed = createHouseholdSchema.safeParse({
    displayName: formData.get('displayName'),
    generalArea: formData.get('generalArea'),
    exactAddress: formData.get('exactAddress') || undefined,
    approxLat: formData.get('approxLat') ?? '',
    approxLng: formData.get('approxLng') ?? '',
    notes: formData.get('notes') || undefined,
  });

  if (!parsed.success) {
    return actionFailure('Please check household details.', parsed.error.flatten().fieldErrors);
  }

  const { data: household, error } = await auth.supabase
    .from('households')
    .insert({
      organization_id: auth.ctx.organization.id,
      display_name: parsed.data.displayName,
      general_area: parsed.data.generalArea,
      exact_address: parsed.data.exactAddress ?? null,
      approx_lat:
        parsed.data.approxLat !== null ? roundApproximateCoord(parsed.data.approxLat) : null,
      approx_lng:
        parsed.data.approxLng !== null ? roundApproximateCoord(parsed.data.approxLng) : null,
      assigned_worker_id: auth.ctx.user.id,
      notes: parsed.data.notes ?? null,
      created_by: auth.ctx.user.id,
    })
    .select('id, household_code')
    .single();

  if (error || !household) {
    return actionFailure(error?.message ?? 'Failed to create household.');
  }

  await recordAuditEvent(auth.supabase, {
    organizationId: auth.ctx.organization.id,
    actorId: auth.ctx.user.id,
    action: 'household.created',
    entityType: 'household',
    entityId: household.id,
    metadata: { household_code: household.household_code },
  });

  revalidatePath(`/org/${slug}/households`);
  redirect(`/org/${slug}/households/${household.id}`);
}

export async function addHouseholdMemberAction(
  slug: string,
  _prevState: ActionResult<{ added: boolean }> | null,
  formData: FormData,
): Promise<ActionResult<{ added: boolean }>> {
  const auth = await authorizeOrgAction(slug, 'people:write');
  if (!auth.ok) return actionFailure(auth.error);

  const parsed = addHouseholdMemberSchema.safeParse({
    householdId: formData.get('householdId'),
    personId: formData.get('personId'),
    relationship: formData.get('relationship'),
    isPrimaryContact: formData.get('isPrimaryContact') === 'on',
  });

  if (!parsed.success) {
    return actionFailure('Select a person and relationship.');
  }

  const { error } = await auth.supabase.from('household_members').insert({
    organization_id: auth.ctx.organization.id,
    household_id: parsed.data.householdId,
    person_id: parsed.data.personId,
    relationship: parsed.data.relationship,
    is_primary_contact: parsed.data.isPrimaryContact,
  });

  if (error) {
    return actionFailure(error.message);
  }

  await recordAuditEvent(auth.supabase, {
    organizationId: auth.ctx.organization.id,
    actorId: auth.ctx.user.id,
    action: 'household.member_added',
    entityType: 'household',
    entityId: parsed.data.householdId,
    metadata: {
      person_id: parsed.data.personId,
      relationship: parsed.data.relationship,
    },
  });

  revalidatePath(`/org/${slug}/households/${parsed.data.householdId}`);
  return actionSuccess({ added: true }, 'Member added to household.');
}
