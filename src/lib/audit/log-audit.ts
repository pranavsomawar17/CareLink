import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database, Json } from '@/types/database';

interface RecordAuditInput {
  organizationId: string;
  actorId: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Json;
}

export async function recordAuditEvent(
  supabase: SupabaseClient<Database>,
  input: RecordAuditInput,
): Promise<void> {
  const { error } = await supabase.from('audit_logs').insert({
    organization_id: input.organizationId,
    actor_id: input.actorId,
    action: input.action,
    entity_type: input.entityType,
    entity_id: input.entityId ?? null,
    metadata: input.metadata ?? {},
  });

  if (error) {
    throw new Error(`Failed to record audit log (${input.action}): ${error.message}`);
  }
}
