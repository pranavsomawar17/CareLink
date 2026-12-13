import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SignInForm } from '@/features/auth/components/auth-forms';

export const metadata = {
  title: 'Sign in',
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-md flex-col justify-center px-4 py-10">
      <Card>
        <CardHeader>
          <CardTitle>Sign in to AidBridge</CardTitle>
          <CardDescription>Access your organization&apos;s workspace.</CardDescription>
        </CardHeader>
        <CardContent>
          <SignInForm nextPath={next} />
        </CardContent>
      </Card>
    </main>
  );
}
