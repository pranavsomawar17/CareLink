import Link from 'next/link';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getDashboardMetrics } from '@/features/dashboard/queries';
import { resolveOrgContext } from '@/lib/org/resolve-org-context';
import { formatDate } from '@/lib/utils';

export const metadata = {
  title: 'Dashboard',
};

export default async function DashboardPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const [{ slug }, { error }] = await Promise.all([params, searchParams]);
  const ctx = await resolveOrgContext(slug, 'reports:read');
  const metrics = await getDashboardMetrics(ctx.organization.id);

  const statCards = [
    { label: 'Households', value: metrics.totalHouseholds },
    { label: 'People registered', value: metrics.totalPeople },
    { label: 'Active cases', value: metrics.activeCases },
    { label: 'Awaiting assessment', value: metrics.assessmentCases },
    { label: 'Overdue tasks', value: metrics.overdueTasks },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--fg)]">
            {ctx.organization.name}
          </h1>
          <p className="text-sm text-[var(--fg-muted)]">
            Live operational overview from your organization database.
          </p>
        </div>

        {ctx.capabilities.has('cases:write') ? (
          <Link
            href={`/org/${slug}/cases/new`}
            className="inline-flex min-h-[44px] items-center rounded-lg bg-[var(--primary)] px-4 text-sm font-medium text-white hover:bg-[var(--primary-hover)]"
          >
            New case
          </Link>
        ) : null}
      </div>

      {error === 'forbidden' ? (
        <Alert variant="error">
          You do not have the required permission to open that section.
        </Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {statCards.map((card) => (
          <Card key={card.label}>
            <CardContent className="p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-[var(--fg-muted)]">
                {card.label}
              </p>
              <p className="mt-2 text-3xl font-bold text-[var(--fg)]">{card.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent cases</CardTitle>
          <Link
            href={`/org/${slug}/cases`}
            className="text-sm font-medium text-[var(--primary)] hover:underline"
          >
            View all
          </Link>
        </CardHeader>
        <CardContent>
          {metrics.recentCases.length === 0 ? (
            <p className="text-sm text-[var(--fg-muted)]">
              No cases yet. Register a person or household and open your first case.
            </p>
          ) : (
            <ul className="divide-y divide-slate-200">
              {metrics.recentCases.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div className="min-w-0">
                    <Link
                      href={`/org/${slug}/cases/${item.id}`}
                      className="font-medium text-[var(--fg)] hover:text-[var(--primary)] hover:underline"
                    >
                      {item.case_number} — {item.title}
                    </Link>
                    <p className="text-xs text-[var(--fg-muted)]">
                      Updated {formatDate(item.updated_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="primary">{item.status}</Badge>
                    <Badge variant={item.priority === 'urgent' ? 'danger' : 'default'}>
                      {item.priority}
                    </Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
