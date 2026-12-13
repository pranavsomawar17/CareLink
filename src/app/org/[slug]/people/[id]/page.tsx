import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getPersonDetail } from '@/features/people/queries';
import { resolveOrgContext } from '@/lib/org/resolve-org-context';
import { formatDate } from '@/lib/utils';

export const metadata = {
  title: 'Person details',
};

export default async function PersonDetailPage({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}) {
  const { slug, id } = await params;
  const ctx = await resolveOrgContext(slug, 'people:read');
  const detail = await getPersonDetail(ctx.organization.id, id);

  if (!detail) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--primary)]">
            {detail.person.person_code}
          </p>
          <h1 className="text-2xl font-bold text-[var(--fg)]">{detail.person.full_name}</h1>
          <p className="text-sm text-[var(--fg-muted)]">
            Area: {detail.person.general_area || 'Unspecified'} · Registered{' '}
            {formatDate(detail.person.created_at)}
          </p>
        </div>
        {ctx.capabilities.has('cases:write') ? (
          <Link
            href={`/org/${slug}/cases/new`}
            className="inline-flex min-h-[44px] items-center rounded-lg bg-[var(--primary)] px-4 text-sm font-medium text-white"
          >
            Open case
          </Link>
        ) : null}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Profile details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>
              <span className="font-medium">Phone:</span> {detail.person.phone || '—'}
            </p>
            <p>
              <span className="font-medium">Email:</span> {detail.person.email || '—'}
            </p>
            <p>
              <span className="font-medium">Birth year:</span> {detail.person.birth_year ?? '—'}
            </p>
            <p>
              <span className="font-medium">Notes:</span> {detail.person.notes || '—'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Households</CardTitle>
          </CardHeader>
          <CardContent>
            {detail.households.length === 0 ? (
              <p className="text-sm text-[var(--fg-muted)]">Not assigned to a household yet.</p>
            ) : (
              <ul className="space-y-2">
                {detail.households.map((membership) => {
                  const hh = Array.isArray(membership.households)
                    ? membership.households[0]
                    : membership.households;
                  if (!hh) return null;
                  return (
                    <li key={membership.id} className="flex items-center justify-between text-sm">
                      <Link
                        href={`/org/${slug}/households/${hh.id}`}
                        className="font-medium text-[var(--primary)] hover:underline"
                      >
                        {hh.household_code} — {hh.display_name}
                      </Link>
                      <Badge>{membership.relationship}</Badge>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Linked cases</CardTitle>
        </CardHeader>
        <CardContent>
          {detail.cases.length === 0 ? (
            <p className="text-sm text-[var(--fg-muted)]">No cases linked directly to this person.</p>
          ) : (
            <ul className="divide-y divide-slate-200">
              {detail.cases.map((c) => (
                <li key={c.id} className="flex items-center justify-between py-2.5 text-sm">
                  <Link
                    href={`/org/${slug}/cases/${c.id}`}
                    className="font-medium text-[var(--primary)] hover:underline"
                  >
                    {c.case_number} — {c.title}
                  </Link>
                  <Badge variant="primary">{c.status}</Badge>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
