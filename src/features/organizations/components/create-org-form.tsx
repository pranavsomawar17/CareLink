'use client';

import { useActionState, useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { slugify } from '@/lib/utils';
import { createOrganizationAction } from '@/features/organizations/actions';

export function CreateOrganizationForm() {
  const [state, action, pending] = useActionState(createOrganizationAction, null);
  const [slug, setSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);

  return (
    <form action={action} className="space-y-4" noValidate>
      {state && !state.ok ? <Alert variant="error">{state.error}</Alert> : null}

      <FormField
        id="name"
        label="Organization name"
        required
        error={state && !state.ok ? state.fieldErrors?.name?.[0] : undefined}
      >
        <Input
          id="name"
          name="name"
          required
          placeholder="e.g. Hope Community Kitchen"
          onChange={(e) => {
            if (!slugEdited) {
              setSlug(slugify(e.target.value));
            }
          }}
        />
      </FormField>

      <FormField
        id="slug"
        label="Workspace URL slug"
        required
        hint="Used in your workspace URL: /org/your-slug/dashboard"
        error={state && !state.ok ? state.fieldErrors?.slug?.[0] : undefined}
      >
        <Input
          id="slug"
          name="slug"
          required
          value={slug}
          onChange={(e) => {
            setSlugEdited(true);
            setSlug(slugify(e.target.value));
          }}
          placeholder="hope-community-kitchen"
        />
      </FormField>

      <FormField id="contactEmail" label="Contact email">
        <Input id="contactEmail" name="contactEmail" type="email" placeholder="team@org.org" />
      </FormField>

      <FormField id="country" label="Country / Region">
        <Input id="country" name="country" placeholder="e.g. Kenya, India, United States" />
      </FormField>

      <FormField id="description" label="Short description">
        <Textarea
          id="description"
          name="description"
          placeholder="Brief overview of programs or services offered"
        />
      </FormField>

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? 'Creating workspace...' : 'Create organization workspace'}
      </Button>
    </form>
  );
}
