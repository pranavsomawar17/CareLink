'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { createPersonAction } from '@/features/people/actions';

interface PersonCreateFormProps {
  slug: string;
  workers: Array<{ user_id: string; full_name: string; email: string }>;
  canAssign: boolean;
}

export function PersonCreateForm({ slug, workers, canAssign }: PersonCreateFormProps) {
  const boundAction = createPersonAction.bind(null, slug);
  const [state, action, pending] = useActionState(boundAction, null);

  const duplicates = state && state.ok ? state.data.duplicates : undefined;

  return (
    <form action={action} className="space-y-4" noValidate>
      {state && !state.ok ? <Alert variant="error">{state.error}</Alert> : null}

      {duplicates && duplicates.length > 0 ? (
        <Alert variant="warning" title="Potential duplicate record(s) detected">
          <ul className="mt-2 list-disc space-y-1 ps-5">
            {duplicates.map((dup) => (
              <li key={dup.id}>
                <Link href={`/org/${slug}/people/${dup.id}`} className="font-medium underline">
                  {dup.person_code}: {dup.full_name}
                </Link>
                {dup.phone ? ` (${dup.phone})` : ''}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs">
            If this is a different person, click &ldquo;Confirm &amp; create anyway&rdquo; below.
          </p>
          <input type="hidden" name="confirmDuplicate" value="true" />
        </Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="fullName"
          label="Full name"
          required
          error={state && !state.ok ? state.fieldErrors?.fullName?.[0] : undefined}
        >
          <Input id="fullName" name="fullName" required placeholder="e.g. Amina Hassan" />
        </FormField>

        <FormField id="preferredName" label="Preferred name">
          <Input id="preferredName" name="preferredName" />
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="phone" label="Phone number">
          <Input id="phone" name="phone" type="tel" inputMode="tel" />
        </FormField>

        <FormField
          id="email"
          label="Email (optional)"
          error={state && !state.ok ? state.fieldErrors?.email?.[0] : undefined}
        >
          <Input id="email" name="email" type="email" />
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <FormField id="generalArea" label="General area / neighborhood">
          <Input id="generalArea" name="generalArea" placeholder="e.g. Ward 4, Eastside" />
        </FormField>

        <FormField
          id="birthYear"
          label="Birth year (optional)"
          hint="Year only to minimize PII"
          error={state && !state.ok ? state.fieldErrors?.birthYear?.[0] : undefined}
        >
          <Input id="birthYear" name="birthYear" type="number" inputMode="numeric" min={1900} max={2100} />
        </FormField>

        <FormField id="gender" label="Gender (optional)">
          <Input id="gender" name="gender" />
        </FormField>
      </div>

      {canAssign ? (
        <FormField id="assignedWorkerId" label="Assigned worker">
          <Select id="assignedWorkerId" name="assignedWorkerId" defaultValue="">
            <option value="">Assign to me</option>
            {workers.map((w) => (
              <option key={w.user_id} value={w.user_id}>
                {w.full_name || w.email}
              </option>
            ))}
          </Select>
        </FormField>
      ) : null}

      <FormField id="notes" label="Notes">
        <Textarea id="notes" name="notes" placeholder="Relevant service delivery notes" />
      </FormField>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending
            ? 'Saving...'
            : duplicates && duplicates.length > 0
              ? 'Confirm & create anyway'
              : 'Register person'}
        </Button>
        <Link
          href={`/org/${slug}/people`}
          className="inline-flex min-h-[44px] items-center rounded-lg px-4 text-sm font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
