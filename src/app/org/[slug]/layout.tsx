import { AppShell } from '@/components/layout/app-shell';
import { getUserOrganizations } from '@/features/organizations/queries';
import { resolveOrgContext } from '@/lib/org/resolve-org-context';
import { ROLE_LABELS } from '@/lib/rbac/presets';

export const dynamic = 'force-dynamic';

export default async function OrgWorkspaceLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const [ctx, organizations] = await Promise.all([
    resolveOrgContext(slug),
    getUserOrganizations(),
  ]);

  return (
    <AppShell
      orgName={ctx.organization.name}
      orgSlug={ctx.organization.slug}
      roleLabel={ROLE_LABELS[ctx.membership.role]}
      userName={ctx.user.fullName}
      organizations={organizations}
      capabilities={Array.from(ctx.capabilities)}
    >
      {children}
    </AppShell>
  );
}
