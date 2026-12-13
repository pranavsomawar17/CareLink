import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CaseCreateForm } from '@/features/cases/components/case-form';
import { listHouseholds } from '@/features/households/queries';
import { getOrganizationMembers } from '@/features/organizations/queries';
import { listPeople } from '@/features/people/queries';
import { resolveOrgContext } from '@/lib/org/resolve-org-context';

export const metadata = {
  title: 'Open new case',
};

export default async function NewCasePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const ctx = await resolveOrgContext(slug, 'cases:write');
  const canAssign = ctx.capabilities.has('cases:assign');

  const [peopleRes, householdsRes, members] = await Promise.all([
    listPeople(ctx.organization.id, { pageSize: 50 }),
    listHouseholds(ctx.organization.id, { pageSize: 50 }),
    canAssign ? getOrganizationMembers(ctx.organization.id) : Promise.resolve([]),
  ]);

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
          <CardTitle>Open new case</CardTitle>
          <CardDescription>
            Associate this case with a person, household, or both.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CaseCreateForm
            slug={slug}
            people={peopleRes.items}
            households={householdsRes.items}
            workers={workers}
            canAssign={canAssign}
          />
        </CardContent>
      </Card>
    </div>
  );
}
