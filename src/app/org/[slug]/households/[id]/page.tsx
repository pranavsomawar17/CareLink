import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AddHouseholdMemberForm } from '@/features/households/components/household-form';
import { getHouseholdDetail } from '@/features/households/queries';
import { listPeople } from '@/features/people/queries';
import { resolveOrgContext } from '@/lib/org/resolve-org-context';
import { formatDate } from '@/lib/utils';

export const metadata = {
  title: 'Household details',
};

export default async function HouseholdDetailPage({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}) {
  const { slug, id } = await params;
  const ctx = await resolveOrgContext(slug, 'people:read');
  const canReadPii = ctx.capabilities.has('people:read_pii');
  const canWrite = ctx.capabilities.has('people:write');

  const [detail, peopleResult] = await Promise.all([
    getHouseholdDetail(ctx.organization.id, id, canReadPii),
    canWrite ? listPeople(ctx.organization.id, { pageSize: 50 }) : Promise.resolve({ items: [] }),
  ]);

  if (!detail) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--primary)]">
          {detail.household.household_code}
        </p>
        <h1 className="text-2xl font-bold text-[var(--fg)]">{detail.household.display_name}</h1>
        <p className="text-sm text-[var(--fg-muted)]">
          General area: {detail.household.general_area || 'Unspecified'} · Created{' '}
          {formatDate(detail.household.created_at)}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Household information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>
              <span className="font-medium">General area:</span> {detail.household.general_area || '—'}
            </p>
            <p>
              <span className="font-medium">Street address:</span>{' '}
              {canReadPii
                ? detail.household.exact_address || '—'
                : 'Restricted (requires people:read_pii)'}
            </p>
            <p>
              <span className="font-medium">Approx. map zone:</span>{' '}
              {detail.household.approx_lat !== null && detail.household.approx_lng !== null
                ? `${detail.household.approx_lat}, ${detail.household.approx_lng}`
                : '—'}
            </p>
            <p>
              <span className="font-medium">Notes:</span> {detail.household.notes || '—'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Household members</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {detail.members.length === 0 ? (
              <p className="text-sm text-[var(--fg-muted)]">No members linked yet.</p>
            ) : (
              <ul className="divide-y divide-slate-200">
                {detail.members.map((m) => {
                  const person = Array.isArray(m.people) ? m.people[0] : m.people;
                  if (!person) return null;
                  return (
                    <li key={m.id} className="flex items-center justify-between py-2 text-sm">
                      <Link
                        href={`/org/${slug}/people/${person.id}`}
                        className="font-medium text-[var(--primary)] hover:underline"
                      >
                        {person.person_code} — {person.full_name}
                      </Link>
                      <div className="flex items-center gap-2">
                        {m.is_primary_contact ? <Badge variant="primary">Primary</Badge> : null}
                        <Badge>{m.relationship}</Badge>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            {canWrite ? (
              <AddHouseholdMemberForm
                slug={slug}
                householdId={detail.household.id}
                people={peopleResult.items}
              />
            ) : null}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Cases for this household</CardTitle>
        </CardHeader>
        <CardContent>
          {detail.cases.length === 0 ? (
            <p className="text-sm text-[var(--fg-muted)]">No cases opened for this household.</p>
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
