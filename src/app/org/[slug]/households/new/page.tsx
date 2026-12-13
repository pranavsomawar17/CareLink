import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { HouseholdCreateForm } from '@/features/households/components/household-form';
import { resolveOrgContext } from '@/lib/org/resolve-org-context';

export const metadata = {
  title: 'Create household',
};

export default async function NewHouseholdPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  await resolveOrgContext(slug, 'people:write');

  return (
    <div className="max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle>Create household</CardTitle>
          <CardDescription>
            Approximate coordinates are rounded automatically so exact street locations remain protected.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <HouseholdCreateForm slug={slug} />
        </CardContent>
      </Card>
    </div>
  );
}
