import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CaseDetailPanel } from '@/features/cases/components/case-detail-panel';
import { getCaseDetail } from '@/features/cases/queries';
import { getOrganizationMembers } from '@/features/organizations/queries';
import { TaskManager } from '@/features/tasks/components/task-manager';
import { resolveOrgContext } from '@/lib/org/resolve-org-context';
import { formatDate } from '@/lib/utils';

export const metadata = {
  title: 'Case details',
};

export default async function CaseDetailPage({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}) {
  const { slug, id } = await params;
  const ctx = await resolveOrgContext(slug, 'cases:read');

  const canWrite = ctx.capabilities.has('cases:write');
  const canAssign = ctx.capabilities.has('cases:assign');
  const canClose = ctx.capabilities.has('cases:close');

  const [detail, members] = await Promise.all([
    getCaseDetail(ctx.organization.id, id),
    canAssign ? getOrganizationMembers(ctx.organization.id) : Promise.resolve([]),
  ]);

  if (!detail) {
    notFound();
  }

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

  const openTaskCount = detail.tasks.filter(
    (t) => t.status === 'todo' || t.status === 'in_progress',
  ).length;

  const formattedNotes = detail.notes.map((n) => ({
    id: n.id,
    body: n.body,
    created_at: n.created_at,
    profiles: Array.isArray(n.profiles) ? (n.profiles[0] ?? null) : n.profiles,
  }));

  const formattedTasks = detail.tasks.map((t) => ({
    id: t.id,
    title: t.title,
    due_at: t.due_at,
    priority: t.priority,
    status: t.status,
    cases: null,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--primary)]">
            {detail.caseRecord.case_number} · {detail.caseRecord.case_type}
          </p>
          <h1 className="text-2xl font-bold text-[var(--fg)]">{detail.caseRecord.title}</h1>
          <p className="text-sm text-[var(--fg-muted)]">
            Opened {formatDate(detail.caseRecord.opened_at)}
            {detail.person ? (
              <>
                {' · Person: '}
                <Link
                  href={`/org/${slug}/people/${detail.person.id}`}
                  className="font-medium text-[var(--primary)] hover:underline"
                >
                  {detail.person.full_name}
                </Link>
              </>
            ) : null}
            {detail.household ? (
              <>
                {' · Household: '}
                <Link
                  href={`/org/${slug}/households/${detail.household.id}`}
                  className="font-medium text-[var(--primary)] hover:underline"
                >
                  {detail.household.display_name}
                </Link>
              </>
            ) : null}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant={detail.caseRecord.status === 'closed' ? 'default' : 'primary'}>
            {detail.caseRecord.status}
          </Badge>
          <Badge variant={detail.caseRecord.priority === 'urgent' ? 'danger' : 'warning'}>
            {detail.caseRecord.priority}
          </Badge>
        </div>
      </div>

      {detail.caseRecord.description ? (
        <Card>
          <CardHeader>
            <CardTitle>Case summary</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="whitespace-pre-wrap text-sm text-[var(--fg)]">
              {detail.caseRecord.description}
            </p>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <CaseDetailPanel
            slug={slug}
            caseRecord={detail.caseRecord}
            openTaskCount={openTaskCount}
            canWrite={canWrite}
            canAssign={canAssign}
            canClose={canClose}
            workers={workers}
            notes={formattedNotes}
          />
        </div>

        <div className="space-y-4">
          <h2 className="text-base font-semibold text-[var(--fg)]">Case tasks</h2>
          <TaskManager
            slug={slug}
            tasks={formattedTasks}
            canWrite={canWrite}
            fixedCaseId={detail.caseRecord.id}
          />
        </div>
      </div>
    </div>
  );
}
