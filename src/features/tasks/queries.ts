import { createServerSupabaseClient } from '@/lib/supabase/server';
import type { TaskStatus } from '@/types/database';

const VALID_TASK_STATUSES: readonly string[] = ['todo', 'in_progress', 'done', 'cancelled'];

function isTaskStatus(value: string): value is TaskStatus {
  return VALID_TASK_STATUSES.includes(value);
}

export async function listTasks(
  organizationId: string,
  options: { status?: string } = {},
) {
  const supabase = await createServerSupabaseClient();
  let req = supabase
    .from('case_tasks')
    .select(
      `
      *,
      cases (
        id,
        case_number,
        title
      )
    `,
    )
    .eq('organization_id', organizationId)
    .order('due_at', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: false })
    .limit(100);

  if (options.status && options.status !== 'all' && isTaskStatus(options.status)) {
    req = req.eq('status', options.status);
  }

  const { data, error } = await req;
  if (error) {
    throw new Error(`Failed to fetch tasks: ${error.message}`);
  }

  return data ?? [];
}
