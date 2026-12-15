'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { actionFailure, actionSuccess, type ActionResult } from '@/lib/action-result';
import { recordAuditEvent } from '@/lib/audit/log-audit';
import { authorizeOrgAction } from '@/lib/org/resolve-org-context';
import { escapeLikePattern } from '@/lib/utils';
import { createPersonSchema } from '@/features/people/schemas';

export async function createPersonAction(
  slug: string,
  _prevState: ActionResult<{
    id?: string;
    duplicates?: Array<{ id: string; person_code: string; full_name: string; phone: string | null }>;
  }> | null,
  formData: FormData,
): Promise<
  ActionResult<{
    id?: string;
    duplicates?: Array<{ id: string; person_code: string; full_name: string; phone: string | null }>;
  }>
> {
  const auth = await authorizeOrgAction(slug, 'people:write');
  if (!auth.ok) return actionFailure(auth.error);

  const parsed = createPersonSchema.safeParse({
    fullName: formData.get('fullName'),
    preferredName: formData.get('preferredName') || undefined,
    phone: formData.get('phone') || undefined,
    email: formData.get('email') || undefined,
    generalArea: formData.get('generalArea') || '',
    birthYear: formData.get('birthYear') ?? '',
    gender: formData.get('gender') || undefined,
    assignedWorkerId: formData.get('assignedWorkerId') || '',
    notes: formData.get('notes') || undefined,
    confirmDuplicate: formData.get('confirmDuplicate') === 'true',
  });

  if (!parsed.success) {
    return actionFailure('Please check the person details.', parsed.error.flatten().fieldErrors);
  }

  let assignedWorkerId = auth.ctx.user.id;
  if (parsed.data.assignedWorkerId && auth.ctx.capabilities.has('cases:assign')) {
    const { data: targetMember } = await auth.supabase
      .from('organization_memberships')
      .select('user_id')
      .eq('organization_id', auth.ctx.organization.id)
      .eq('user_id', parsed.data.assignedWorkerId)
      .eq('status', 'active')
      .maybeSingle();

    if (!targetMember) {
      return actionFailure('Selected worker is not an active member of this organization.');
    }
    assignedWorkerId = targetMember.user_id;
  }

  // Potential duplicate warning check unless confirmed
  if (!parsed.data.confirmDuplicate) {
    const [nameMatch, phoneMatch] = await Promise.all([
      auth.supabase
        .from('people')
        .select('id, person_code, full_name, phone')
        .eq('organization_id', auth.ctx.organization.id)
        .is('archived_at', null)
        .ilike('full_name', `%${escapeLikePattern(parsed.data.fullName)}%`)
        .limit(5),
      parsed.data.phone
        ? auth.supabase
            .from('people')
            .select('id, person_code, full_name, phone')
            .eq('organization_id', auth.ctx.organization.id)
            .is('archived_at', null)
            .eq('phone', parsed.data.phone)
            .limit(5)
        : Promise.resolve({ data: [] as Array<{ id: string; person_code: string; full_name: string; phone: string | null }> }),
    ]);

    const seen = new Set<string>();
    const duplicates = [...(nameMatch.data ?? []), ...(phoneMatch.data ?? [])].filter((row) => {
      if (seen.has(row.id)) return false;
      seen.add(row.id);
      return true;
    });

    if (duplicates.length > 0) {
      return actionSuccess(
        { duplicates },
        'Potential duplicate record(s) found. Review below or submit again to confirm.',
      );
    }
  }

  const { data: person, error } = await auth.supabase
    .from('people')
    .insert({
      organization_id: auth.ctx.organization.id,
      full_name: parsed.data.fullName,
      preferred_name: parsed.data.preferredName ?? null,
      phone: parsed.data.phone ?? null,
      email: parsed.data.email || null,
      general_area: parsed.data.generalArea,
      birth_year: parsed.data.birthYear,
      gender: parsed.data.gender ?? null,
      notes: parsed.data.notes ?? null,
      assigned_worker_id: assignedWorkerId,
      created_by: auth.ctx.user.id,
    })
    .select('id, person_code')
    .single();

  if (error || !person) {
    return actionFailure(error?.message ?? 'Failed to register person.');
  }

  await recordAuditEvent(auth.supabase, {
    organizationId: auth.ctx.organization.id,
    actorId: auth.ctx.user.id,
    action: 'person.created',
    entityType: 'person',
    entityId: person.id,
    metadata: { person_code: person.person_code },
  });

  revalidatePath(`/org/${slug}/people`);
  redirect(`/org/${slug}/people/${person.id}`);
}

export async function archivePersonAction(
  slug: string,
  personId: string,
): Promise<ActionResult<{ archived: boolean }>> {
  const auth = await authorizeOrgAction(slug, 'people:write');
  if (!auth.ok) return actionFailure(auth.error);

  const { error } = await auth.supabase
    .from('people')
    .update({ archived_at: new Date().toISOString() })
    .eq('id', personId)
    .eq('organization_id', auth.ctx.organization.id)
    .is('archived_at', null);

  if (error) {
    return actionFailure(error.message);
  }

  await recordAuditEvent(auth.supabase, {
    organizationId: auth.ctx.organization.id,
    actorId: auth.ctx.user.id,
    action: 'person.archived',
    entityType: 'person',
    entityId: personId,
  });

  revalidatePath(`/org/${slug}/people`);
  return actionSuccess({ archived: true }, 'Person record archived.');
}
