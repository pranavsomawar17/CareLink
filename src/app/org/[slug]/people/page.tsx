import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { listPeople } from '@/features/people/queries';
import { resolveOrgContext } from '@/lib/org/resolve-org-context';
import { formatDate } from '@/lib/utils';

export const metadata = {
  title: 'People',
};

export default async function PeoplePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const [{ slug }, { q, page }] = await Promise.all([params, searchParams]);
  const ctx = await resolveOrgContext(slug, 'people:read');
  const currentPage = Number(page) > 0 ? Number(page) : 1;
  const result = await listPeople(ctx.organization.id, { query: q, page: currentPage });
  const canWrite = ctx.capabilities.has('people:write');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--fg)]">People</h1>
          <p className="text-sm text-[var(--fg-muted)]">
            {result.total} active beneficiary record(s) in {ctx.organization.name}.
          </p>
        </div>

        {canWrite ? (
          <Link
            href={`/org/${slug}/people/new`}
            className="inline-flex min-h-[44px] items-center rounded-lg bg-[var(--primary)] px-4 text-sm font-medium text-white hover:bg-[var(--primary-hover)]"
          >
            Register person
          </Link>
        ) : null}
      </div>

      <form method="GET" className="flex flex-wrap gap-2">
        <label htmlFor="people-search" className="sr-only">
          Search people
        </label>
        <Input
          id="people-search"
          name="q"
          defaultValue={q ?? ''}
          placeholder="Search by name, person code, or phone..."
          className="max-w-sm"
        />
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </form>

      {result.items.length === 0 ? (
        <EmptyState
          title="No people found"
          description="Register a person to link households, cases, and assistance records."
          action={
            canWrite ? (
              <Link
                href={`/org/${slug}/people/new`}
                className="inline-flex min-h-[44px] items-center rounded-lg bg-[var(--primary)] px-4 text-sm font-medium text-white"
              >
                Register first person
              </Link>
            ) : undefined
          }
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <ul className="divide-y divide-slate-200">
              {result.items.map((person) => (
                <li key={person.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <Link
                      href={`/org/${slug}/people/${person.id}`}
                      className="font-semibold text-[var(--fg)] hover:text-[var(--primary)] hover:underline"
                    >
                      {person.person_code} — {person.full_name}
                    </Link>
                    <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
                      {person.general_area || 'Area not set'}
                      {person.phone ? ` · ${person.phone}` : ''} · Added {formatDate(person.created_at)}
                    </p>
                  </div>
                  <Link
                    href={`/org/${slug}/people/${person.id}`}
                    className="inline-flex min-h-[36px] items-center rounded-lg border border-[var(--border)] px-3 text-xs font-medium hover:bg-slate-50"
                  >
                    View
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
