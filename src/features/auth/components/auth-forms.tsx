'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import {
  requestPasswordResetAction,
  signInAction,
  signUpAction,
  updatePasswordAction,
} from '@/features/auth/actions';

export function SignInForm({ nextPath }: { nextPath?: string }) {
  const [state, action, pending] = useActionState(signInAction, null);

  return (
    <form action={action} className="space-y-4" noValidate>
      {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}

      {state && !state.ok ? <Alert variant="error">{state.error}</Alert> : null}

      <FormField
        id="email"
        label="Email address"
        required
        error={state && !state.ok ? state.fieldErrors?.email?.[0] : undefined}
      >
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          aria-invalid={Boolean(state && !state.ok && state.fieldErrors?.email)}
        />
      </FormField>

      <FormField
        id="password"
        label="Password"
        required
        error={state && !state.ok ? state.fieldErrors?.password?.[0] : undefined}
      >
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={Boolean(state && !state.ok && state.fieldErrors?.password)}
        />
      </FormField>

      <div className="flex items-center justify-between text-sm">
        <Link href="/forgot-password" className="font-medium text-[var(--primary)] hover:underline">
          Forgot password?
        </Link>
        <Link href="/sign-up" className="font-medium text-[var(--primary)] hover:underline">
          Create account
        </Link>
      </div>

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? 'Signing in...' : 'Sign in'}
      </Button>
    </form>
  );
}

export function SignUpForm({ nextPath }: { nextPath?: string }) {
  const [state, action, pending] = useActionState(signUpAction, null);

  return (
    <form action={action} className="space-y-4" noValidate>
      {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}

      {state && !state.ok ? <Alert variant="error">{state.error}</Alert> : null}
      {state && state.ok ? <Alert variant="success">{state.data.message}</Alert> : null}

      <FormField
        id="fullName"
        label="Full name"
        required
        error={state && !state.ok ? state.fieldErrors?.fullName?.[0] : undefined}
      >
        <Input
          id="fullName"
          name="fullName"
          type="text"
          autoComplete="name"
          required
          aria-invalid={Boolean(state && !state.ok && state.fieldErrors?.fullName)}
        />
      </FormField>

      <FormField
        id="email"
        label="Work or personal email"
        required
        error={state && !state.ok ? state.fieldErrors?.email?.[0] : undefined}
      >
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          aria-invalid={Boolean(state && !state.ok && state.fieldErrors?.email)}
        />
      </FormField>

      <FormField
        id="password"
        label="Password"
        required
        hint="Minimum 8 characters."
        error={state && !state.ok ? state.fieldErrors?.password?.[0] : undefined}
      >
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          aria-invalid={Boolean(state && !state.ok && state.fieldErrors?.password)}
        />
      </FormField>

      <p className="text-sm text-[var(--fg-muted)]">
        Already have an account?{' '}
        <Link href="/sign-in" className="font-medium text-[var(--primary)] hover:underline">
          Sign in
        </Link>
      </p>

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? 'Creating account...' : 'Create account'}
      </Button>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestPasswordResetAction, null);

  return (
    <form action={action} className="space-y-4" noValidate>
      {state && !state.ok ? <Alert variant="error">{state.error}</Alert> : null}
      {state && state.ok ? <Alert variant="success">{state.data.message}</Alert> : null}

      <FormField
        id="email"
        label="Account email"
        required
        error={state && !state.ok ? state.fieldErrors?.email?.[0] : undefined}
      >
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </FormField>

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? 'Sending reset link...' : 'Send reset link'}
      </Button>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(updatePasswordAction, null);

  return (
    <form action={action} className="space-y-4" noValidate>
      {state && !state.ok ? <Alert variant="error">{state.error}</Alert> : null}

      <FormField
        id="password"
        label="New password"
        required
        hint="Minimum 8 characters."
        error={state && !state.ok ? state.fieldErrors?.password?.[0] : undefined}
      >
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
        />
      </FormField>

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? 'Updating password...' : 'Update password'}
      </Button>
    </form>
  );
}
