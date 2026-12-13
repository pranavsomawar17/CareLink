'use client';

import { useActionState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { updateOrganizationSettingsAction } from '@/features/organizations/actions';

interface OrgSettingsFormProps {
  slug: string;
  initial: {
    name: string;
    description: string | null;
    contact_email: string | null;
    contact_phone: string | null;
    country: string | null;
  };
  canEdit: boolean;
}

export function OrgSettingsForm({ slug, initial, canEdit }: OrgSettingsFormProps) {
  const boundAction = updateOrganizationSettingsAction.bind(null, slug);
  const [state, action, pending] = useActionState(boundAction, null);

  return (
    <form action={action} className="space-y-4" noValidate>
      {state && !state.ok ? <Alert variant="error">{state.error}</Alert> : null}
      {state && state.ok ? <Alert variant="success">{state.message}</Alert> : null}

      <FormField id="org-name" label="Organization name" required>
        <Input
          id="org-name"
          name="name"
          defaultValue={initial.name}
          disabled={!canEdit}
          required
        />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="org-email" label="Contact email">
          <Input
            id="org-email"
            name="contactEmail"
            type="email"
            defaultValue={initial.contact_email ?? ''}
            disabled={!canEdit}
          />
        </FormField>
        <FormField id="org-phone" label="Contact phone">
          <Input
            id="org-phone"
            name="contactPhone"
            defaultValue={initial.contact_phone ?? ''}
            disabled={!canEdit}
          />
        </FormField>
      </div>

      <FormField id="org-country" label="Country / Region">
        <Input
          id="org-country"
          name="country"
          defaultValue={initial.country ?? ''}
          disabled={!canEdit}
        />
      </FormField>

      <FormField id="org-description" label="Description">
        <Textarea
          id="org-description"
          name="description"
          defaultValue={initial.description ?? ''}
          disabled={!canEdit}
        />
      </FormField>

      {canEdit ? (
        <Button type="submit" disabled={pending}>
          {pending ? 'Saving settings...' : 'Save organization settings'}
        </Button>
      ) : null}
    </form>
  );
}
