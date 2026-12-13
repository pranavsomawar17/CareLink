import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Alert } from '@/components/ui/alert';
import { Card, CardContent } from '@/components/ui/card';
import { getUserOrganizations } from '@/features/organizations/queries';
import { isSupabaseConfigured } from '@/lib/env';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const configured = isSupabaseConfigured();

  if (configured) {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const orgs = await getUserOrganizations();
      if (orgs.length > 0 && orgs[0]) {
        redirect(`/org/${orgs[0].slug}/dashboard`);
      }
      redirect('/onboarding');
    }
  }

  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-4xl flex-col justify-center px-4 py-12 sm:px-6">
      <div className="space-y-6">
        <span className="inline-block rounded-full bg-teal-100 px-3 py-1 text-xs font-semibold text-teal-900">
          Community Assistance &amp; Case Management
        </span>

        <h1 className="text-3xl font-bold tracking-tight text-[var(--fg)] sm:text-5xl">
          AidBridge
        </h1>

        <p className="max-w-2xl text-base text-[var(--fg-muted)] sm:text-lg">
          Coordinate households, cases, tasks, and community relief operations in one
          isolated, mobile-friendly multi-organization workspace built for low-bandwidth environments.
        </p>

        {!configured ? (
          <Alert variant="warning" title="Supabase environment variables not set">
            Copy <code>.env.example</code> to <code>.env.local</code>, add your Supabase URL
            and anon key, and run the SQL migrations in <code>supabase/migrations/</code> to
            enable authentication and database persistence.
          </Alert>
        ) : null}

        <div className="flex flex-wrap gap-3">
          <Link
            href="/sign-in"
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[var(--primary)] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[var(--primary-hover)]"
          >
            Sign in
          </Link>
          <Link
            href="/sign-up"
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-6 py-2.5 text-sm font-semibold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
          >
            Create organization account
          </Link>
        </div>

        <div className="grid gap-4 pt-6 sm:grid-cols-3">
          <Card>
            <CardContent>
              <h2 className="text-sm font-semibold text-[var(--fg)]">Tenant Isolation</h2>
              <p className="mt-1 text-sm text-[var(--fg-muted)]">
                URL-scoped workspaces enforced end-to-end with PostgreSQL Row Level Security.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <h2 className="text-sm font-semibold text-[var(--fg)]">Capability RBAC</h2>
              <p className="mt-1 text-sm text-[var(--fg-muted)]">
                7 NGO role presets backed by fine-grained capabilities and immutable audit trails.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <h2 className="text-sm font-semibold text-[var(--fg)]">Field-Ready UX</h2>
              <p className="mt-1 text-sm text-[var(--fg-muted)]">
                Compact server-rendered views designed for mobile screens and unreliable networks.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
