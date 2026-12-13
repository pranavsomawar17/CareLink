import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getOrganizationMembers } from '@/features/organizations/queries';
import { PersonCreateForm } from '@/features/people/components/person-form';
import { resolveOrgContext } from '@/lib/org/resolve-org-context';

export const metadata = {
  title: 'Register person',
};

export default async function NewPersonPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const ctx = await resolveOrgContext(slug, 'people:write');
  const canAssign = ctx.capabilities.has('cases:assign');

  const members = canAssign ? await getOrganizationMembers(ctx.organization.id) : [];
  const workers = members
    .filter((m) => m.status === 'active')
    .map((m) => {
      const p = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles;
      return {
        user_id: m.user_id,
        full_name: p?.full_name ?? '',
        email: p?.email ?? '',
      };
    });

  return (
    <div className="max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle>Register person</CardTitle>
          <CardDescription>
            Collect only details needed for assistance delivery. Potential duplicates are flagged automatically.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <PersonCreateForm slug={slug} workers={workers} canAssign={canAssign} />
        </CardContent>
      </Card>
    </div>
  );
}
