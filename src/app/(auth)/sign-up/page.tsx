import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SignUpForm } from '@/features/auth/components/auth-forms';

export const metadata = {
  title: 'Create account',
};

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-md flex-col justify-center px-4 py-10">
      <Card>
        <CardHeader>
          <CardTitle>Create your AidBridge account</CardTitle>
          <CardDescription>Register to start or join an organization workspace.</CardDescription>
        </CardHeader>
        <CardContent>
          <SignUpForm nextPath={next} />
        </CardContent>
      </Card>
    </main>
  );
}
