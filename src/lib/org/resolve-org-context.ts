import { cache } from 'react';
import { notFound, redirect } from 'next/navigation';
import type { Database } from '@/types/database';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import {
  hasCapability,
  resolveCapabilities,
  type Capability,
} from '@/lib/rbac/presets';

export interface OrgContext {
  user: {
    id: string;
    email: string;
    fullName: string;
  };
  organization: Database['public']['Tables']['organizations']['Row'];
  membership: Database['public']['Tables']['organization_memberships']['Row'];
  capabilities: Set<Capability>;
}

type OrgLookupResult =
  | { status: 'unauthenticated' }
  | { status: 'not_found' }
  | { status: 'inactive_profile' }
  | { status: 'ok'; ctx: OrgContext };

const loadOrgContext = cache(async (slug: string): Promise<OrgLookupResult> => {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { status: 'unauthenticated' };
  }

  const [
    { data: profile, error: profileError },
    { data: org, error: orgError },
  ] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, email, full_name, is_active')
      .eq('id', user.id)
      .maybeSingle(),
    supabase
      .from('organizations')
      .select('*')
      .eq('slug', slug)
      .is('archived_at', null)
      .maybeSingle(),
  ]);

  if (profileError) {
    console.error('[resolveOrgContext] profile query error:', profileError.message);
    throw new Error(`Failed to verify user profile: ${profileError.message}`);
  }

  if (orgError) {
    console.error('[resolveOrgContext] organization query error:', orgError.message);
    throw new Error(`Failed to load organization: ${orgError.message}`);
  }

  if (!profile || !profile.is_active) {
    return { status: 'inactive_profile' };
  }

  if (!org) {
    return { status: 'not_found' };
  }

  const { data: membership, error: membershipError } = await supabase
    .from('organization_memberships')
    .select('*')
    .eq('organization_id', org.id)
    .eq('user_id', user.id)
    .eq('status', 'active')
    .maybeSingle();

  if (membershipError) {
    console.error('[resolveOrgContext] membership query error:', membershipError.message);
    throw new Error(`Failed to verify organization membership: ${membershipError.message}`);
  }

  if (!membership) {
    return { status: 'not_found' };
  }

  const capabilities = resolveCapabilities(
    membership.role,
    membership.granted_capabilities,
    membership.revoked_capabilities,
  );

  return {
    status: 'ok',
    ctx: {
      user: {
        id: profile.id,
        email: profile.email,
        fullName: profile.full_name || profile.email,
      },
      organization: org,
      membership,
      capabilities,
    },
  };
});

export async function resolveOrgContext(
  slug: string,
  requiredCapability?: Capability,
): Promise<OrgContext> {
  const result = await loadOrgContext(slug);

  if (result.status === 'unauthenticated') {
    redirect(`/sign-in?next=${encodeURIComponent(`/org/${slug}/dashboard`)}`);
  }

  if (result.status === 'inactive_profile' || result.status === 'not_found') {
    notFound();
  }

  if (requiredCapability && !hasCapability(result.ctx.capabilities, requiredCapability)) {
    if (
      requiredCapability !== 'reports:read' &&
      hasCapability(result.ctx.capabilities, 'reports:read')
    ) {
      redirect(`/org/${slug}/dashboard?error=forbidden`);
    }
    redirect('/onboarding?error=forbidden');
  }

  return result.ctx;
}

export async function authorizeOrgAction(
  slug: string,
  requiredCapability?: Capability,
): Promise<
  | {
      ok: true;
      ctx: OrgContext;
      supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>;
    }
  | { ok: false; error: string }
> {
  const result = await loadOrgContext(slug);

  if (result.status === 'unauthenticated') {
    return { ok: false, error: 'You must be signed in to perform this action.' };
  }

  if (result.status === 'inactive_profile') {
    return { ok: false, error: 'Your user account is currently deactivated.' };
  }

  if (result.status === 'not_found') {
    return { ok: false, error: 'Organization access not found or membership suspended.' };
  }

  if (requiredCapability && !hasCapability(result.ctx.capabilities, requiredCapability)) {
    return {
      ok: false,
      error: 'You do not have permission to perform this action.',
    };
  }

  const supabase = await createServerSupabaseClient();
  return { ok: true, ctx: result.ctx, supabase };
}
