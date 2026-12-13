import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Alert } from '@/components/ui/alert';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CreateOrganizationForm } from '@/features/organizations/components/create-org-form';
import { getUserOrganizations } from '@/features/organizations/queries';
import { isSupabaseConfigured } from '@/lib/env';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Organization onboarding',
};

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (!isSupabaseConfigured()) {
    redirect('/');
  }

  const supabase = await createServerSupabaseClient();
  const [{ data: { user } }, { error: errorParam }] = await Promise.all([
    supabase.auth.getUser(),
    searchParams,
  ]);

  if (!user) {
    redirect('/sign-in?next=/onboarding');
  }

  const existingOrgs = await getUserOrganizations();

  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-xl flex-col justify-center px-4 py-10">
      <div className="space-y-6">
        {errorParam === 'forbidden' ? (
          <Alert variant="error">
            You do not have permission to open that workspace page.
          </Alert>
        ) : null}
        {existingOrgs.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>Your workspaces</CardTitle>
              <CardDescription>Open an existing organization or create a new one below.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {existingOrgs.map((org) => (
                <Link
                  key={org.id}
                  href={`/org/${org.slug}/dashboard`}
                  className="flex min-h-[44px] items-center justify-between rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium hover:bg-slate-50"
                >
                  <span>{org.name}</span>
                  <span className="text-xs text-[var(--fg-muted)]">/org/{org.slug}</span>
                </Link>
              ))}
            </CardContent>
          </Card>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle>Create an organization workspace</CardTitle>
            <CardDescription>
              You will automatically become the Owner of this isolated workspace.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CreateOrganizationForm />
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
