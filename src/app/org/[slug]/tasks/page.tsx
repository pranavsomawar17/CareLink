import { TaskManager } from '@/features/tasks/components/task-manager';
import { listTasks } from '@/features/tasks/queries';
import { resolveOrgContext } from '@/lib/org/resolve-org-context';

export const metadata = {
  title: 'Tasks',
};

export default async function TasksPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ slug }, { status }] = await Promise.all([params, searchParams]);
  const ctx = await resolveOrgContext(slug, 'cases:read');
  const rawTasks = await listTasks(ctx.organization.id, { status });

  const tasks = rawTasks.map((t) => ({
    id: t.id,
    title: t.title,
    due_at: t.due_at,
    priority: t.priority,
    status: t.status,
    cases: Array.isArray(t.cases) ? (t.cases[0] ?? null) : t.cases,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--fg)]">Tasks</h1>
        <p className="text-sm text-[var(--fg-muted)]">
          Track follow-ups and overdue activities across {ctx.organization.name}.
        </p>
      </div>

      <TaskManager
        slug={slug}
        tasks={tasks}
        canWrite={ctx.capabilities.has('cases:write')}
      />
    </div>
  );
}
