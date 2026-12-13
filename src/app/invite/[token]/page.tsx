import Link from 'next/link';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { acceptInvitationAction } from '@/features/organizations/actions';
import { isSupabaseConfigured } from '@/lib/env';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Accept invitation',
};

export default async function AcceptInvitePage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { token } = await params;
  const { error: errorMessage } = await searchParams;

  if (!isSupabaseConfigured()) {
    return (
      <main className="mx-auto flex min-h-[100dvh] max-w-md flex-col justify-center px-4 py-10">
        <Alert variant="warning">Supabase is not configured yet.</Alert>
      </main>
    );
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  async function handleAccept() {
    'use server';
    const result = await acceptInvitationAction(token);
    if (!result.ok) {
      const { redirect } = await import('next/navigation');
      redirect(`/invite/${token}?error=${encodeURIComponent(result.error)}`);
    }
  }

  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-md flex-col justify-center px-4 py-10">
      <Card>
        <CardHeader>
          <CardTitle>Organization invitation</CardTitle>
          <CardDescription>Join your team&apos;s AidBridge workspace.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {errorMessage ? <Alert variant="error">{errorMessage}</Alert> : null}

          {!user ? (
            <div className="space-y-3">
              <p className="text-sm text-[var(--fg-muted)]">
                Sign in or create an account with the invited email address to accept this invitation.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  href={`/sign-in?next=${encodeURIComponent(`/invite/${token}`)}`}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-lg bg-[var(--primary)] px-4 text-sm font-medium text-white"
                >
                  Sign in
                </Link>
                <Link
                  href={`/sign-up?next=${encodeURIComponent(`/invite/${token}`)}`}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-lg border border-[var(--border)] px-4 text-sm font-medium"
                >
                  Create account
                </Link>
              </div>
            </div>
          ) : (
            <form action={handleAccept} className="space-y-4">
              <p className="text-sm text-[var(--fg-muted)]">
                Signed in as <span className="font-medium text-[var(--fg)]">{user.email}</span>.
              </p>
              <Button type="submit" className="w-full">
                Accept invitation &amp; enter workspace
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
