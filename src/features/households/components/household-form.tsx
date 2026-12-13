'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { addHouseholdMemberAction, createHouseholdAction } from '@/features/households/actions';

export function HouseholdCreateForm({ slug }: { slug: string }) {
  const boundAction = createHouseholdAction.bind(null, slug);
  const [state, action, pending] = useActionState(boundAction, null);

  return (
    <form action={action} className="space-y-4" noValidate>
      {state && !state.ok ? <Alert variant="error">{state.error}</Alert> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="displayName"
          label="Household name"
          required
          error={state && !state.ok ? state.fieldErrors?.displayName?.[0] : undefined}
        >
          <Input id="displayName" name="displayName" required placeholder="e.g. Hassan Family" />
        </FormField>

        <FormField
          id="generalArea"
          label="General area / zone"
          required
          hint="Visible on maps and general searches"
          error={state && !state.ok ? state.fieldErrors?.generalArea?.[0] : undefined}
        >
          <Input id="generalArea" name="generalArea" required placeholder="e.g. North Ward" />
        </FormField>
      </div>

      <FormField
        id="exactAddress"
        label="Street address (optional, restricted)"
        hint="Only visible to roles with people:read_pii permission"
      >
        <Input id="exactAddress" name="exactAddress" />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="approxLat" label="Approximate latitude (optional)" hint="Automatically rounded (~1 km) for privacy">
          <Input id="approxLat" name="approxLat" type="number" step="any" />
        </FormField>
        <FormField id="approxLng" label="Approximate longitude (optional)" hint="Automatically rounded (~1 km) for privacy">
          <Input id="approxLng" name="approxLng" type="number" step="any" />
        </FormField>
      </div>

      <FormField id="notes" label="Household notes">
        <Textarea id="notes" name="notes" />
      </FormField>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? 'Saving...' : 'Create household'}
        </Button>
        <Link
          href={`/org/${slug}/households`}
          className="inline-flex min-h-[44px] items-center rounded-lg px-4 text-sm font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}

export function AddHouseholdMemberForm({
  slug,
  householdId,
  people,
}: {
  slug: string;
  householdId: string;
  people: Array<{ id: string; person_code: string; full_name: string }>;
}) {
  const boundAction = addHouseholdMemberAction.bind(null, slug);
  const [state, action, pending] = useActionState(boundAction, null);

  return (
    <form action={action} className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4" noValidate>
      <input type="hidden" name="householdId" value={householdId} />
      <h3 className="text-sm font-semibold text-[var(--fg)]">Add household member</h3>

      {state && !state.ok ? <Alert variant="error">{state.error}</Alert> : null}
      {state && state.ok ? <Alert variant="success">{state.message}</Alert> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="member-person" label="Person" required>
          <Select id="member-person" name="personId" required defaultValue="">
            <option value="" disabled>
              Select person...
            </option>
            {people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.person_code} — {p.full_name}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField id="member-relationship" label="Relationship" required>
          <Select id="member-relationship" name="relationship" defaultValue="head" required>
            <option value="head">Head of household</option>
            <option value="spouse">Spouse / Partner</option>
            <option value="child">Child</option>
            <option value="dependent">Dependent</option>
            <option value="relative">Relative</option>
            <option value="other">Other</option>
          </Select>
        </FormField>
      </div>

      <label className="flex min-h-[40px] items-center gap-2 text-sm text-[var(--fg)]">
        <input type="checkbox" name="isPrimaryContact" className="h-4 w-4 rounded border-slate-300" />
        <span>Primary household contact</span>
      </label>

      <Button type="submit" size="sm" disabled={pending || people.length === 0}>
        {pending ? 'Adding...' : 'Add member'}
      </Button>
    </form>
  );
}
