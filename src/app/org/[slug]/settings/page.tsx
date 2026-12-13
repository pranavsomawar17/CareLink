import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { MembersManager } from '@/features/organizations/components/members-manager';
import { OrgSettingsForm } from '@/features/organizations/components/org-settings-form';
import {
  getOrganizationInvitations,
  getOrganizationMembers,
} from '@/features/organizations/queries';
import { resolveOrgContext } from '@/lib/org/resolve-org-context';

export const metadata = {
  title: 'Organization settings',
};

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const ctx = await resolveOrgContext(slug, 'org:manage_members');

  const [rawMembers, invitations] = await Promise.all([
    getOrganizationMembers(ctx.organization.id),
    getOrganizationInvitations(ctx.organization.id),
  ]);

  const members = rawMembers.map((m) => ({
    id: m.id,
    user_id: m.user_id,
    role: m.role,
    status: m.status,
    joined_at: m.joined_at,
    profiles: Array.isArray(m.profiles) ? (m.profiles[0] ?? null) : m.profiles,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--fg)]">Organization settings</h1>
        <p className="text-sm text-[var(--fg-muted)]">
          Manage workspace profile, staff invitations, and role permissions.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Organization profile</CardTitle>
          <CardDescription>Slug: /org/{ctx.organization.slug}</CardDescription>
        </CardHeader>
        <CardContent>
          <OrgSettingsForm
            slug={slug}
            initial={ctx.organization}
            canEdit={ctx.capabilities.has('org:manage_settings')}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Team &amp; access control</CardTitle>
          <CardDescription>
            All permissions are enforced server-side and in PostgreSQL Row Level Security.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <MembersManager
            slug={slug}
            currentUserId={ctx.user.id}
            canTransferOwnership={ctx.capabilities.has('org:transfer_ownership')}
            members={members}
            invitations={invitations}
          />
        </CardContent>
      </Card>
    </div>
  );
}
