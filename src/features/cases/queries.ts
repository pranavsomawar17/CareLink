import { createServerSupabaseClient } from '@/lib/supabase/server';
import { sanitizePostgrestSearch } from '@/lib/utils';
import { CASE_PRIORITIES, CASE_STATUSES } from '@/features/cases/schemas';
import type { CasePriority, CaseStatus } from '@/types/database';

function isCaseStatus(value: string): value is CaseStatus {
  return (CASE_STATUSES as readonly string[]).includes(value);
}

function isCasePriority(value: string): value is CasePriority {
  return (CASE_PRIORITIES as readonly string[]).includes(value);
}

export async function listCases(
  organizationId: string,
  options: {
    status?: string;
    priority?: string;
    query?: string;
    page?: number;
    pageSize?: number;
  } = {},
) {
  const supabase = await createServerSupabaseClient();
  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.min(50, Math.max(10, options.pageSize ?? 25));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let req = supabase
    .from('cases')
    .select('*', { count: 'exact' })
    .eq('organization_id', organizationId)
    .is('archived_at', null)
    .order('updated_at', { ascending: false })
    .range(from, to);

  if (options.status && options.status !== 'all' && isCaseStatus(options.status)) {
    req = req.eq('status', options.status);
  }

  if (options.priority && options.priority !== 'all' && isCasePriority(options.priority)) {
    req = req.eq('priority', options.priority);
  }

  if (options.query?.trim()) {
    const q = sanitizePostgrestSearch(options.query);
    if (q) {
      req = req.or(`title.ilike.%${q}%,case_number.ilike.%${q}%,case_type.ilike.%${q}%`);
    }
  }

  const { data, count, error } = await req;
  if (error) {
    throw new Error(`Failed to fetch cases: ${error.message}`);
  }

  return {
    items: data ?? [],
    total: count ?? 0,
    page,
    pageSize,
  };
}

export async function getCaseDetail(organizationId: string, caseId: string) {
  const supabase = await createServerSupabaseClient();

  const [
    { data: caseRecord, error },
    { data: notes },
    { data: tasks },
    { data: appointments },
  ] = await Promise.all([
    supabase
      .from('cases')
      .select('*')
      .eq('organization_id', organizationId)
      .eq('id', caseId)
      .maybeSingle(),
    supabase
      .from('case_notes')
      .select(
        `
        *,
        profiles:author_id (
          full_name,
          email
        )
      `,
      )
      .eq('organization_id', organizationId)
      .eq('case_id', caseId)
      .order('created_at', { ascending: false }),
    supabase
      .from('case_tasks')
      .select('*')
      .eq('organization_id', organizationId)
      .eq('case_id', caseId)
      .order('created_at', { ascending: false }),
    supabase
      .from('appointments')
      .select('*')
      .eq('organization_id', organizationId)
      .eq('case_id', caseId)
      .order('starts_at', { ascending: true }),
  ]);

  if (error) {
    throw new Error(`Failed to fetch case details: ${error.message}`);
  }

  if (!caseRecord) return null;

  const [personResult, householdResult] = await Promise.all([
    caseRecord.person_id
      ? supabase
          .from('people')
          .select('id, person_code, full_name')
          .eq('organization_id', organizationId)
          .eq('id', caseRecord.person_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    caseRecord.household_id
      ? supabase
          .from('households')
          .select('id, household_code, display_name, general_area')
          .eq('organization_id', organizationId)
          .eq('id', caseRecord.household_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  return {
    caseRecord,
    person: personResult.data,
    household: householdResult.data,
    notes: notes ?? [],
    tasks: tasks ?? [],
    appointments: appointments ?? [],
  };
}
