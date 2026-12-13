import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { listAuditLogs } from '@/features/audit/queries';
import { resolveOrgContext } from '@/lib/org/resolve-org-context';
import { formatDateTime } from '@/lib/utils';

export const metadata = {
  title: 'Audit log',
};

export default async function AuditLogPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const ctx = await resolveOrgContext(slug, 'audit:read');
  const logs = await listAuditLogs(ctx.organization.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--fg)]">Audit log</h1>
        <p className="text-sm text-[var(--fg-muted)]">
          Immutable operational history for {ctx.organization.name}.
        </p>
      </div>

      <Card>
        <CardContent className="p-0">
          {logs.length === 0 ? (
            <p className="p-5 text-sm text-[var(--fg-muted)]">No audit events recorded yet.</p>
          ) : (
            <ul className="divide-y divide-slate-200">
              {logs.map((entry) => {
                const actor = Array.isArray(entry.profiles)
                  ? entry.profiles[0]
                  : entry.profiles;
                return (
                  <li key={entry.id} className="space-y-1 p-4 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Badge variant="primary">{entry.action}</Badge>
                        <span className="font-medium text-[var(--fg)]">
                          {entry.entity_type}
                        </span>
                      </div>
                      <span className="text-xs text-[var(--fg-muted)]">
                        {formatDateTime(entry.created_at)}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--fg-muted)]">
                      Actor: {actor?.full_name || actor?.email || 'System'}
                      {entry.entity_id ? ` · Entity: ${entry.entity_id}` : ''}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
