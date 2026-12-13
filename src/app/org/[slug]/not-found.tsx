import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function OrgNotFound() {
  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-md flex-col justify-center px-4 py-10">
      <Card>
        <CardHeader>
          <CardTitle>Workspace not found</CardTitle>
          <CardDescription>
            This organization does not exist, or your membership is not active.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Link
            href="/onboarding"
            className="inline-flex min-h-[44px] items-center rounded-lg bg-[var(--primary)] px-4 text-sm font-medium text-white"
          >
            Go to workspaces
          </Link>
          <Link
            href="/sign-in"
            className="inline-flex min-h-[44px] items-center rounded-lg border border-[var(--border)] px-4 text-sm font-medium"
          >
            Sign in
          </Link>
        </CardContent>
      </Card>
    </main>
  );
}
