'use server';

import { redirect } from 'next/navigation';
import { actionFailure, actionSuccess, type ActionResult } from '@/lib/action-result';
import { getPublicEnv, isSupabaseConfigured } from '@/lib/env';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
} from '@/features/auth/schemas';

function sanitizeNextPath(next: string | undefined): string {
  if (!next || !next.startsWith('/') || next.startsWith('//')) {
    return '/';
  }
  return next;
}

export async function signInAction(
  _prevState: ActionResult<{ redirectTo?: string }> | null,
  formData: FormData,
): Promise<ActionResult<{ redirectTo?: string }>> {
  if (!isSupabaseConfigured()) {
    return actionFailure('Supabase is not configured. Add credentials in .env.local.');
  }

  const parsed = signInSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
    next: formData.get('next') || undefined,
  });

  if (!parsed.success) {
    return actionFailure(
      'Please check the highlighted fields.',
      parsed.error.flatten().fieldErrors,
    );
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return actionFailure(error.message);
  }

  redirect(sanitizeNextPath(parsed.data.next));
}

export async function signUpAction(
  _prevState: ActionResult<{ message: string }> | null,
  formData: FormData,
): Promise<ActionResult<{ message: string }>> {
  if (!isSupabaseConfigured()) {
    return actionFailure('Supabase is not configured. Add credentials in .env.local.');
  }

  const parsed = signUpSchema.safeParse({
    fullName: formData.get('fullName'),
    email: formData.get('email'),
    password: formData.get('password'),
    next: formData.get('next') || undefined,
  });

  if (!parsed.success) {
    return actionFailure(
      'Please check the highlighted fields.',
      parsed.error.flatten().fieldErrors,
    );
  }

  const supabase = await createServerSupabaseClient();
  const { NEXT_PUBLIC_APP_URL } = getPublicEnv();
  const nextPath = sanitizeNextPath(parsed.data.next);

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: `${NEXT_PUBLIC_APP_URL}/auth/callback?next=${encodeURIComponent(nextPath)}`,
    },
  });

  if (error) {
    return actionFailure(error.message);
  }

  if (data.session) {
    redirect(nextPath === '/' ? '/onboarding' : nextPath);
  }

  return actionSuccess({
    message: 'Check your email to verify your account before signing in.',
  });
}

export async function requestPasswordResetAction(
  _prevState: ActionResult<{ message: string }> | null,
  formData: FormData,
): Promise<ActionResult<{ message: string }>> {
  if (!isSupabaseConfigured()) {
    return actionFailure('Supabase is not configured. Add credentials in .env.local.');
  }

  const parsed = forgotPasswordSchema.safeParse({
    email: formData.get('email'),
  });

  if (!parsed.success) {
    return actionFailure(
      'Please enter a valid email address.',
      parsed.error.flatten().fieldErrors,
    );
  }

  const supabase = await createServerSupabaseClient();
  const { NEXT_PUBLIC_APP_URL } = getPublicEnv();

  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${NEXT_PUBLIC_APP_URL}/auth/callback?next=/reset-password`,
  });

  if (error) {
    return actionFailure(error.message);
  }

  return actionSuccess({
    message: 'If an account matches that email, a password reset link has been sent.',
  });
}

export async function updatePasswordAction(
  _prevState: ActionResult<{ message: string }> | null,
  formData: FormData,
): Promise<ActionResult<{ message: string }>> {
  if (!isSupabaseConfigured()) {
    return actionFailure('Supabase is not configured.');
  }

  const parsed = resetPasswordSchema.safeParse({
    password: formData.get('password'),
  });

  if (!parsed.success) {
    return actionFailure(
      'Please choose a stronger password.',
      parsed.error.flatten().fieldErrors,
    );
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return actionFailure(error.message);
  }

  redirect('/');
}

export async function signOutAction(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    await supabase.auth.signOut();
  }
  redirect('/sign-in');
}
