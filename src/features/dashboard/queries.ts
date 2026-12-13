import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function getDashboardMetrics(organizationId: string) {
  const supabase = await createServerSupabaseClient();
  const nowIso = new Date().toISOString();

  const [
    householdsRes,
    peopleRes,
    activeCasesRes,
    assessmentCasesRes,
    overdueTasksRes,
    recentCasesRes,
  ] = await Promise.all([
    supabase
      .from('households')
      .select('id', { count: 'exact', head: true })
      .eq('organization_id', organizationId)
      .is('archived_at', null),
    supabase
      .from('people')
      .select('id', { count: 'exact', head: true })
      .eq('organization_id', organizationId)
      .is('archived_at', null),
    supabase
      .from('cases')
      .select('id', { count: 'exact', head: true })
      .eq('organization_id', organizationId)
      .is('archived_at', null)
      .in('status', ['new', 'assessment', 'active', 'waiting']),
    supabase
      .from('cases')
      .select('id', { count: 'exact', head: true })
      .eq('organization_id', organizationId)
      .is('archived_at', null)
      .eq('status', 'assessment'),
    supabase
      .from('case_tasks')
      .select('id', { count: 'exact', head: true })
      .eq('organization_id', organizationId)
      .in('status', ['todo', 'in_progress'])
      .lt('due_at', nowIso),
    supabase
      .from('cases')
      .select('id, case_number, title, status, priority, updated_at')
      .eq('organization_id', organizationId)
      .is('archived_at', null)
      .order('updated_at', { ascending: false })
      .limit(5),
  ]);

  return {
    totalHouseholds: householdsRes.count ?? 0,
    totalPeople: peopleRes.count ?? 0,
    activeCases: activeCasesRes.count ?? 0,
    assessmentCases: assessmentCasesRes.count ?? 0,
    overdueTasks: overdueTasksRes.count ?? 0,
    recentCases: recentCasesRes.data ?? [],
  };
}
