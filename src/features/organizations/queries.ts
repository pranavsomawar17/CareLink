import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/env';

export async function getUserOrganizations() {
  if (!isSupabaseConfigured()) {
    return [];
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return [];
  }

  const { data } = await supabase
    .from('organization_memberships')
    .select(
      `
      role,
      status,
      organizations!inner (
        id,
        name,
        slug,
        archived_at
      )
    `,
    )
    .eq('user_id', user.id)
    .eq('status', 'active')
    .is('organizations.archived_at', null);

  if (!data) return [];

  return data.map((row) => {
    const org = Array.isArray(row.organizations)
      ? row.organizations[0]
      : row.organizations;
    return {
      id: org.id,
      name: org.name,
      slug: org.slug,
      role: row.role,
    };
  });
}

export async function getOrganizationMembers(organizationId: string) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from('organization_memberships')
    .select(
      `
      id,
      user_id,
      role,
      status,
      granted_capabilities,
      revoked_capabilities,
      joined_at,
      profiles!organization_memberships_user_id_fkey (
        id,
        email,
        full_name,
        is_active
      )
    `,
    )
    .eq('organization_id', organizationId)
    .order('joined_at', { ascending: true });

  if (error) {
    throw new Error(`Failed to load organization members: ${error.message}`);
  }

  return data ?? [];
}

export async function getOrganizationInvitations(organizationId: string) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from('organization_invitations')
    .select('id, email, role, granted_capabilities, expires_at, accepted_at, revoked_at, created_at')
    .eq('organization_id', organizationId)
    .is('accepted_at', null)
    .is('revoked_at', null)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to load invitations: ${error.message}`);
  }

  return data ?? [];
}
