import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function listAuditLogs(organizationId: string, limit = 50) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from('audit_logs')
    .select(
      `
      id,
      action,
      entity_type,
      entity_id,
      metadata,
      created_at,
      profiles:actor_id (
        full_name,
        email
      )
    `,
    )
    .eq('organization_id', organizationId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(`Failed to fetch audit logs: ${error.message}`);
  }

  return data ?? [];
}
