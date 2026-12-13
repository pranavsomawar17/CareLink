import { createServerSupabaseClient } from '@/lib/supabase/server';
import { sanitizePostgrestSearch } from '@/lib/utils';

export async function listPeople(
  organizationId: string,
  options: { query?: string; includeArchived?: boolean; page?: number; pageSize?: number } = {},
) {
  const supabase = await createServerSupabaseClient();
  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.min(50, Math.max(10, options.pageSize ?? 25));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let req = supabase
    .from('people')
    .select('*', { count: 'exact' })
    .eq('organization_id', organizationId)
    .order('created_at', { ascending: false })
    .range(from, to);

  if (!options.includeArchived) {
    req = req.is('archived_at', null);
  }

  if (options.query?.trim()) {
    const q = sanitizePostgrestSearch(options.query);
    if (q) {
      req = req.or(`full_name.ilike.%${q}%,person_code.ilike.%${q}%,phone.ilike.%${q}%`);
    }
  }

  const { data, count, error } = await req;
  if (error) {
    throw new Error(`Failed to fetch people: ${error.message}`);
  }

  return {
    items: data ?? [],
    total: count ?? 0,
    page,
    pageSize,
  };
}

export async function getPersonDetail(organizationId: string, personId: string) {
  const supabase = await createServerSupabaseClient();

  const [{ data: person, error }, { data: memberships }, { data: cases }] = await Promise.all([
    supabase
      .from('people')
      .select('*')
      .eq('organization_id', organizationId)
      .eq('id', personId)
      .maybeSingle(),
    supabase
      .from('household_members')
      .select(
        `
        id,
        relationship,
        is_primary_contact,
        households!inner (
          id,
          household_code,
          display_name,
          general_area
        )
      `,
      )
      .eq('organization_id', organizationId)
      .eq('person_id', personId),
    supabase
      .from('cases')
      .select('id, case_number, title, status, priority, opened_at')
      .eq('organization_id', organizationId)
      .eq('person_id', personId)
      .is('archived_at', null)
      .order('opened_at', { ascending: false }),
  ]);

  if (error) {
    throw new Error(`Failed to load person: ${error.message}`);
  }

  if (!person) return null;

  return {
    person,
    households: memberships ?? [],
    cases: cases ?? [],
  };
}
