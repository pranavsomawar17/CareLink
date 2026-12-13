import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
  await resolveOrgContext(slug, 'people:write');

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
          <PersonCreateForm slug={slug} />
        </CardContent>
      </Card>
    </div>
  );
}
