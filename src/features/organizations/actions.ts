'use server';

import crypto from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { actionFailure, actionSuccess, type ActionResult } from '@/lib/action-result';
import { recordAuditEvent } from '@/lib/audit/log-audit';
import { getPublicEnv, isSupabaseConfigured } from '@/lib/env';
import { authorizeOrgAction } from '@/lib/org/resolve-org-context';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { slugify } from '@/lib/utils';
import {
  createOrgSchema,
  inviteMemberSchema,
  updateMemberSchema,
  updateOrgSettingsSchema,
} from '@/features/organizations/schemas';

export async function createOrganizationAction(
  _prevState: ActionResult<{ slug: string }> | null,
  formData: FormData,
): Promise<ActionResult<{ slug: string }>> {
  if (!isSupabaseConfigured()) {
    return actionFailure('Supabase is not configured.');
  }

  const rawName = String(formData.get('name') ?? '');
  const rawSlug = String(formData.get('slug') ?? '') || slugify(rawName);

  const parsed = createOrgSchema.safeParse({
    name: rawName,
    slug: rawSlug,
    description: formData.get('description') || undefined,
    contactEmail: formData.get('contactEmail') || undefined,
    country: formData.get('country') || undefined,
  });

  if (!parsed.success) {
    return actionFailure(
      'Please check the organization details.',
      parsed.error.flatten().fieldErrors,
    );
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return actionFailure('You must be signed in to create an organization.');
  }

  const { error } = await supabase.rpc('create_organization_with_owner', {
    p_name: parsed.data.name,
    p_slug: parsed.data.slug,
    p_description: parsed.data.description ?? null,
    p_contact_email: parsed.data.contactEmail || null,
    p_country: parsed.data.country ?? null,
  });

  if (error) {
    if (error.message.includes('duplicate key') || error.message.includes('slug')) {
      return actionFailure('That workspace URL slug is already taken. Choose another.', {
        slug: ['This URL slug is already in use.'],
      });
    }
    return actionFailure(error.message);
  }

  redirect(`/org/${parsed.data.slug}/dashboard`);
}

export async function updateOrganizationSettingsAction(
  slug: string,
  _prevState: ActionResult<{ updated: boolean }> | null,
  formData: FormData,
): Promise<ActionResult<{ updated: boolean }>> {
  const auth = await authorizeOrgAction(slug, 'org:manage_settings');
  if (!auth.ok) return actionFailure(auth.error);

  const parsed = updateOrgSettingsSchema.safeParse({
    name: formData.get('name'),
    description: formData.get('description') || undefined,
    contactEmail: formData.get('contactEmail') || undefined,
    contactPhone: formData.get('contactPhone') || undefined,
    country: formData.get('country') || undefined,
  });

  if (!parsed.success) {
    return actionFailure('Invalid settings.', parsed.error.flatten().fieldErrors);
  }

  const { error } = await auth.supabase
    .from('organizations')
    .update({
      name: parsed.data.name,
      description: parsed.data.description ?? null,
      contact_email: parsed.data.contactEmail || null,
      contact_phone: parsed.data.contactPhone || null,
      country: parsed.data.country ?? null,
    })
    .eq('id', auth.ctx.organization.id);

  if (error) {
    return actionFailure(error.message);
  }

  await recordAuditEvent(auth.supabase, {
    organizationId: auth.ctx.organization.id,
    actorId: auth.ctx.user.id,
    action: 'organization.settings_updated',
    entityType: 'organization',
    entityId: auth.ctx.organization.id,
    metadata: { name: parsed.data.name },
  });

  revalidatePath(`/org/${slug}`, 'layout');
  return actionSuccess({ updated: true }, 'Organization settings updated.');
}

export async function inviteMemberAction(
  slug: string,
  _prevState: ActionResult<{ inviteUrl: string }> | null,
  formData: FormData,
): Promise<ActionResult<{ inviteUrl: string }>> {
  const auth = await authorizeOrgAction(slug, 'org:manage_members');
  if (!auth.ok) return actionFailure(auth.error);

  const grantedCapabilities = formData.getAll('grantedCapabilities').map(String);

  const parsed = inviteMemberSchema.safeParse({
    email: formData.get('email'),
    role: formData.get('role'),
    grantedCapabilities,
  });

  if (!parsed.success) {
    return actionFailure('Invalid invitation details.', parsed.error.flatten().fieldErrors);
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  const { data: invite, error } = await auth.supabase
    .from('organization_invitations')
    .insert({
      organization_id: auth.ctx.organization.id,
      email: parsed.data.email,
      role: parsed.data.role,
      granted_capabilities: parsed.data.grantedCapabilities,
      token_hash: tokenHash,
      invited_by: auth.ctx.user.id,
      expires_at: expiresAt,
    })
    .select('id')
    .single();

  if (error || !invite) {
    return actionFailure(error?.message ?? 'Failed to create invitation.');
  }

  await recordAuditEvent(auth.supabase, {
    organizationId: auth.ctx.organization.id,
    actorId: auth.ctx.user.id,
    action: 'member.invited',
    entityType: 'organization_invitation',
    entityId: invite.id,
    metadata: { email: parsed.data.email, role: parsed.data.role },
  });

  const { NEXT_PUBLIC_APP_URL } = getPublicEnv();
  const inviteUrl = `${NEXT_PUBLIC_APP_URL}/invite/${rawToken}`;

  revalidatePath(`/org/${slug}/settings`);
  return actionSuccess(
    { inviteUrl },
    `Invitation created for ${parsed.data.email}. Share the invite link securely.`,
  );
}

export async function acceptInvitationAction(token: string): Promise<ActionResult<{ orgId: string }>> {
  if (!isSupabaseConfigured()) {
    return actionFailure('Supabase is not configured.');
  }

  if (!token || token.length < 16) {
    return actionFailure('Invalid invitation token.');
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/sign-in?next=${encodeURIComponent(`/invite/${token}`)}`);
  }

  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const { data: orgId, error } = await supabase.rpc('accept_organization_invitation', {
    p_token_hash: tokenHash,
  });

  if (error || !orgId) {
    return actionFailure(error?.message ?? 'Unable to accept invitation.');
  }

  const { data: org } = await supabase
    .from('organizations')
    .select('slug')
    .eq('id', orgId)
    .single();

  if (org?.slug) {
    redirect(`/org/${org.slug}/dashboard`);
  }

  redirect('/');
}

export async function updateMemberAction(
  slug: string,
  _prevState: ActionResult<{ updated: boolean }> | null,
  formData: FormData,
): Promise<ActionResult<{ updated: boolean }>> {
  const auth = await authorizeOrgAction(slug, 'org:manage_members');
  if (!auth.ok) return actionFailure(auth.error);

  const parsed = updateMemberSchema.safeParse({
    membershipId: formData.get('membershipId'),
    role: formData.get('role'),
    status: formData.get('status'),
    grantedCapabilities: formData.getAll('grantedCapabilities').map(String),
    revokedCapabilities: formData.getAll('revokedCapabilities').map(String),
  });

  if (!parsed.success) {
    return actionFailure('Invalid membership update.');
  }

  const { data: existing } = await auth.supabase
    .from('organization_memberships')
    .select('id, user_id, role')
    .eq('id', parsed.data.membershipId)
    .eq('organization_id', auth.ctx.organization.id)
    .maybeSingle();

  if (!existing) {
    return actionFailure('Membership not found.');
  }

  if (existing.user_id === auth.ctx.user.id && parsed.data.status === 'suspended') {
    return actionFailure('You cannot suspend your own membership.');
  }

  if (
    (existing.role === 'owner' || parsed.data.role === 'owner') &&
    !auth.ctx.capabilities.has('org:transfer_ownership')
  ) {
    return actionFailure('Only an organization Owner can modify ownership.');
  }

  const { error } = await auth.supabase
    .from('organization_memberships')
    .update({
      role: parsed.data.role,
      status: parsed.data.status,
      granted_capabilities: parsed.data.grantedCapabilities,
      revoked_capabilities: parsed.data.revokedCapabilities,
    })
    .eq('id', existing.id)
    .eq('organization_id', auth.ctx.organization.id);

  if (error) {
    return actionFailure(error.message);
  }

  await recordAuditEvent(auth.supabase, {
    organizationId: auth.ctx.organization.id,
    actorId: auth.ctx.user.id,
    action: 'member.updated',
    entityType: 'organization_membership',
    entityId: existing.id,
    metadata: {
      role: parsed.data.role,
      status: parsed.data.status,
    },
  });

  revalidatePath(`/org/${slug}/settings`);
  return actionSuccess({ updated: true }, 'Member updated.');
}
