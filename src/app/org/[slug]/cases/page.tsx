import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { listCases } from '@/features/cases/queries';
import { resolveOrgContext } from '@/lib/org/resolve-org-context';
import { formatDate } from '@/lib/utils';

export const metadata = {
  title: 'Cases',
};

export default async function CasesPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string; status?: string; priority?: string; page?: string }>;
}) {
  const [{ slug }, { q, status, priority, page }] = await Promise.all([params, searchParams]);
  const ctx = await resolveOrgContext(slug, 'cases:read');
  const currentPage = Number(page) > 0 ? Number(page) : 1;
  const result = await listCases(ctx.organization.id, {
    query: q,
    status,
    priority,
    page: currentPage,
  });
  const canWrite = ctx.capabilities.has('cases:write');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--fg)]">Cases</h1>
          <p className="text-sm text-[var(--fg-muted)]">
            {result.total} case(s) tracked in {ctx.organization.name}.
          </p>
        </div>

        {canWrite ? (
          <Link
            href={`/org/${slug}/cases/new`}
            className="inline-flex min-h-[44px] items-center rounded-lg bg-[var(--primary)] px-4 text-sm font-medium text-white hover:bg-[var(--primary-hover)]"
          >
            Open new case
          </Link>
        ) : null}
      </div>

      <form method="GET" className="grid gap-2 sm:grid-cols-4">
        <label htmlFor="case-q" className="sr-only">
          Search cases
        </label>
        <Input
          id="case-q"
          name="q"
          defaultValue={q ?? ''}
          placeholder="Search case number, title, type..."
          className="sm:col-span-2"
        />
        <Select aria-label="Filter by status" name="status" defaultValue={status ?? 'all'}>
          <option value="all">All statuses</option>
          <option value="new">New</option>
          <option value="assessment">Assessment</option>
          <option value="active">Active</option>
          <option value="waiting">Waiting</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </Select>
        <div className="flex gap-2">
          <Select aria-label="Filter by priority" name="priority" defaultValue={priority ?? 'all'}>
            <option value="all">All priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </Select>
          <Button type="submit" variant="secondary">
            Filter
          </Button>
        </div>
      </form>

      {result.items.length === 0 ? (
        <EmptyState
          title="No matching cases"
          description="Open a case linked to a person or household to coordinate services and tasks."
          action={
            canWrite ? (
              <Link
                href={`/org/${slug}/cases/new`}
                className="inline-flex min-h-[44px] items-center rounded-lg bg-[var(--primary)] px-4 text-sm font-medium text-white"
              >
                Open first case
              </Link>
            ) : undefined
          }
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <ul className="divide-y divide-slate-200">
              {result.items.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <Link
                      href={`/org/${slug}/cases/${item.id}`}
                      className="font-semibold text-[var(--fg)] hover:text-[var(--primary)] hover:underline"
                    >
                      {item.case_number} — {item.title}
                    </Link>
                    <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
                      {item.case_type} · Opened {formatDate(item.opened_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={item.status === 'closed' ? 'default' : 'primary'}>
                      {item.status}
                    </Badge>
                    <Badge variant={item.priority === 'urgent' ? 'danger' : 'warning'}>
                      {item.priority}
                    </Badge>
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
