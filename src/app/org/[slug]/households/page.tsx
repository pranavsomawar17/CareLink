import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { listHouseholds } from '@/features/households/queries';
import { resolveOrgContext } from '@/lib/org/resolve-org-context';
import { formatDate } from '@/lib/utils';

export const metadata = {
  title: 'Households',
};

export default async function HouseholdsPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const [{ slug }, { q, page }] = await Promise.all([params, searchParams]);
  const ctx = await resolveOrgContext(slug, 'people:read');
  const currentPage = Number(page) > 0 ? Number(page) : 1;
  const result = await listHouseholds(ctx.organization.id, {
    query: q,
    canReadPii: ctx.capabilities.has('people:read_pii'),
    page: currentPage,
  });
  const canWrite = ctx.capabilities.has('people:write');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--fg)]">Households</h1>
          <p className="text-sm text-[var(--fg-muted)]">
            {result.total} active household record(s) in {ctx.organization.name}.
          </p>
        </div>

        {canWrite ? (
          <Link
            href={`/org/${slug}/households/new`}
            className="inline-flex min-h-[44px] items-center rounded-lg bg-[var(--primary)] px-4 text-sm font-medium text-white hover:bg-[var(--primary-hover)]"
          >
            Create household
          </Link>
        ) : null}
      </div>

      <form method="GET" className="flex flex-wrap gap-2">
        <label htmlFor="households-search" className="sr-only">
          Search households
        </label>
        <Input
          id="households-search"
          name="q"
          defaultValue={q ?? ''}
          placeholder="Search by household name, code, or area..."
          className="max-w-sm"
        />
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </form>

      {result.items.length === 0 ? (
        <EmptyState
          title="No households found"
          description="Create a household record to group family members and track assistance."
          action={
            canWrite ? (
              <Link
                href={`/org/${slug}/households/new`}
                className="inline-flex min-h-[44px] items-center rounded-lg bg-[var(--primary)] px-4 text-sm font-medium text-white"
              >
                Create first household
              </Link>
            ) : undefined
          }
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <ul className="divide-y divide-slate-200">
              {result.items.map((hh) => (
                <li key={hh.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <Link
                      href={`/org/${slug}/households/${hh.id}`}
                      className="font-semibold text-[var(--fg)] hover:text-[var(--primary)] hover:underline"
                    >
                      {hh.household_code} — {hh.display_name}
                    </Link>
                    <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
                      Area: {hh.general_area || 'Unspecified'} · Created {formatDate(hh.created_at)}
                    </p>
                  </div>
                  <Link
                    href={`/org/${slug}/households/${hh.id}`}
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
