import { createServerSupabaseClient } from '@/lib/supabase/server';
import { sanitizePostgrestSearch } from '@/lib/utils';

export async function listHouseholds(
  organizationId: string,
  options: { query?: string; canReadPii?: boolean; page?: number; pageSize?: number } = {},
) {
  const supabase = await createServerSupabaseClient();
  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.min(50, Math.max(10, options.pageSize ?? 25));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let req = supabase
    .from('households')
    .select('*', { count: 'exact' })
    .eq('organization_id', organizationId)
    .is('archived_at', null)
    .order('created_at', { ascending: false })
    .range(from, to);

  if (options.query?.trim()) {
    const q = sanitizePostgrestSearch(options.query);
    if (q) {
      req = req.or(`display_name.ilike.%${q}%,household_code.ilike.%${q}%,general_area.ilike.%${q}%`);
    }
  }

  const { data, count, error } = await req;
  if (error) {
    throw new Error(`Failed to fetch households: ${error.message}`);
  }

  // Strip exact street address unless caller holds people:read_pii
  const items = (data ?? []).map((hh) => ({
    ...hh,
    exact_address: options.canReadPii ? hh.exact_address : null,
  }));

  return {
    items,
    total: count ?? 0,
    page,
    pageSize,
  };
}

export async function getHouseholdDetail(
  organizationId: string,
  householdId: string,
  canReadPii: boolean,
) {
  const supabase = await createServerSupabaseClient();

  const [{ data: household, error }, { data: members }, { data: cases }] = await Promise.all([
    supabase
      .from('households')
      .select('*')
      .eq('organization_id', organizationId)
      .eq('id', householdId)
      .maybeSingle(),
    supabase
      .from('household_members')
      .select(
        `
        id,
        relationship,
        is_primary_contact,
        people!inner (
          id,
          person_code,
          full_name,
          phone
        )
      `,
      )
      .eq('organization_id', organizationId)
      .eq('household_id', householdId),
    supabase
      .from('cases')
      .select('id, case_number, title, status, priority, opened_at')
      .eq('organization_id', organizationId)
      .eq('household_id', householdId)
      .is('archived_at', null)
      .order('opened_at', { ascending: false }),
  ]);

  if (error) {
    throw new Error(`Failed to load household: ${error.message}`);
  }

  if (!household) return null;

  return {
    household: {
      ...household,
      exact_address: canReadPii ? household.exact_address : null,
    },
    members: members ?? [],
    cases: cases ?? [],
  };
}
