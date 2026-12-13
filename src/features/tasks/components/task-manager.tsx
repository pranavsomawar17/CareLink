'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { createTaskAction, updateTaskStatusAction } from '@/features/tasks/actions';
import { formatDate } from '@/lib/utils';
import type { CasePriority, TaskStatus } from '@/types/database';

interface TaskItem {
  id: string;
  title: string;
  due_at: string | null;
  priority: CasePriority;
  status: TaskStatus;
  cases: { id: string; case_number: string; title: string } | null;
}

export function TaskManager({
  slug,
  tasks,
  canWrite,
  fixedCaseId,
}: {
  slug: string;
  tasks: TaskItem[];
  canWrite: boolean;
  fixedCaseId?: string;
}) {
  const boundCreate = createTaskAction.bind(null, slug);
  const [state, action, pending] = useActionState(boundCreate, null);

  return (
    <div className="space-y-6">
      {canWrite ? (
        <form action={action} className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4" noValidate>
          {fixedCaseId ? <input type="hidden" name="caseId" value={fixedCaseId} /> : null}
          <h3 className="text-sm font-semibold text-[var(--fg)]">New task</h3>
          {state && !state.ok ? <Alert variant="error">{state.error}</Alert> : null}
          {state && state.ok ? <Alert variant="success">{state.message}</Alert> : null}

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <FormField id="task-title" label="Task title" required>
                <Input id="task-title" name="title" required placeholder="e.g. Call household to verify address" />
              </FormField>
            </div>
            <FormField id="task-priority" label="Priority">
              <Select id="task-priority" name="priority" defaultValue="medium">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </Select>
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="task-due" label="Due date (optional)">
              <Input id="task-due" name="dueAt" type="date" />
            </FormField>
            <FormField id="task-desc" label="Details (optional)">
              <Input id="task-desc" name="description" />
            </FormField>
          </div>

          <Button type="submit" size="sm" disabled={pending}>
            {pending ? 'Creating...' : 'Add task'}
          </Button>
        </form>
      ) : null}

      {tasks.length === 0 ? (
        <p className="text-sm text-[var(--fg-muted)]">No tasks found.</p>
      ) : (
        <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {tasks.map((task) => (
            <TaskRow key={task.id} slug={slug} task={task} canWrite={canWrite} />
          ))}
        </ul>
      )}
    </div>
  );
}

function TaskRow({
  slug,
  task,
  canWrite,
}: {
  slug: string;
  task: TaskItem;
  canWrite: boolean;
}) {
  const boundUpdate = updateTaskStatusAction.bind(null, slug);
  const [state, action, pending] = useActionState(boundUpdate, null);
  const overdue =
    task.due_at &&
    (task.status === 'todo' || task.status === 'in_progress') &&
    new Date(task.due_at).getTime() < Date.now();

  return (
    <li className="space-y-2 p-4">
      {state && !state.ok ? <Alert variant="error">{state.error}</Alert> : null}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-medium text-[var(--fg)]">{task.title}</p>
            {overdue ? <Badge variant="danger">Overdue</Badge> : null}
            <Badge variant={task.status === 'done' ? 'success' : 'default'}>
              {task.status.replace('_', ' ')}
            </Badge>
          </div>
          <p className="mt-1 text-xs text-[var(--fg-muted)]">
            Due: {formatDate(task.due_at)} · Priority: {task.priority}
            {task.cases ? (
              <>
                {' · '}
                <Link
                  href={`/org/${slug}/cases/${task.cases.id}`}
                  className="font-medium text-[var(--primary)] hover:underline"
                >
                  {task.cases.case_number}
                </Link>
              </>
            ) : null}
          </p>
        </div>

        {canWrite ? (
          <form action={action} className="flex items-center gap-2">
            <input type="hidden" name="taskId" value={task.id} />
            <Select
              aria-label={`Status for ${task.title}`}
              name="status"
              defaultValue={task.status}
              className="min-h-[38px] w-36 text-xs"
            >
              <option value="todo">To do</option>
              <option value="in_progress">In progress</option>
              <option value="done">Done</option>
              <option value="cancelled">Cancelled</option>
            </Select>
            <Button type="submit" size="sm" variant="secondary" disabled={pending}>
              {pending ? '...' : 'Update'}
            </Button>
          </form>
        ) : null}
      </div>
    </li>
  );
}
