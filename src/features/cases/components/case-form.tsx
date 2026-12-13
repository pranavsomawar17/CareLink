'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { createCaseAction } from '@/features/cases/actions';

interface CaseFormProps {
  slug: string;
  people: Array<{ id: string; person_code: string; full_name: string }>;
  households: Array<{ id: string; household_code: string; display_name: string }>;
  workers: Array<{ user_id: string; full_name: string; email: string }>;
  canAssign: boolean;
}

export function CaseCreateForm({
  slug,
  people,
  households,
  workers,
  canAssign,
}: CaseFormProps) {
  const boundAction = createCaseAction.bind(null, slug);
  const [state, action, pending] = useActionState(boundAction, null);

  return (
    <form action={action} className="space-y-4" noValidate>
      {state && !state.ok ? <Alert variant="error">{state.error}</Alert> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="title"
          label="Case title"
          required
          error={state && !state.ok ? state.fieldErrors?.title?.[0] : undefined}
        >
          <Input id="title" name="title" required placeholder="e.g. Emergency food & rent intake" />
        </FormField>

        <FormField
          id="caseType"
          label="Case type"
          required
          error={state && !state.ok ? state.fieldErrors?.caseType?.[0] : undefined}
        >
          <Input id="caseType" name="caseType" required placeholder="e.g. Food Assistance, Housing" />
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="personId"
          label="Person"
          hint="Select a person, a household, or both"
          error={state && !state.ok ? state.fieldErrors?.personId?.[0] : undefined}
        >
          <Select id="personId" name="personId" defaultValue="">
            <option value="">None selected</option>
            {people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.person_code} — {p.full_name}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField id="householdId" label="Household">
          <Select id="householdId" name="householdId" defaultValue="">
            <option value="">None selected</option>
            {households.map((hh) => (
              <option key={hh.id} value={hh.id}>
                {hh.household_code} — {hh.display_name}
              </option>
            ))}
          </Select>
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="priority" label="Priority" required>
          <Select id="priority" name="priority" defaultValue="medium">
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </Select>
        </FormField>

        {canAssign ? (
          <FormField id="assignedWorkerId" label="Assign worker">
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
      </div>

      <FormField id="description" label="Case summary">
        <Textarea id="description" name="description" placeholder="Initial assessment and context" />
      </FormField>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? 'Opening case...' : 'Open case'}
        </Button>
        <Link
          href={`/org/${slug}/cases`}
          className="inline-flex min-h-[44px] items-center rounded-lg px-4 text-sm font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
