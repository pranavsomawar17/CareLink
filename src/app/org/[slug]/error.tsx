'use client';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

export default function OrgError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="space-y-4 py-6">
      <Alert variant="error" title="Unable to load this view">
        {error.message || 'An unexpected error occurred while loading organization data.'}
      </Alert>
      <Button onClick={reset} variant="secondary">
        Try again
      </Button>
    </div>
  );
}
