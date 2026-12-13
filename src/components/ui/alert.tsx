import * as React from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'info' | 'error' | 'success' | 'warning';
  title?: string;
}

export function Alert({
  variant = 'info',
  title,
  children,
  className,
  ...props
}: AlertProps) {
  const styles = {
    info: 'border-slate-300 bg-slate-50 text-slate-900',
    error: 'border-red-300 bg-red-50 text-red-900',
    success: 'border-emerald-300 bg-emerald-50 text-emerald-900',
    warning: 'border-amber-300 bg-amber-50 text-amber-900',
  }[variant];

  const Icon =
    variant === 'error' || variant === 'warning'
      ? AlertCircle
      : variant === 'success'
        ? CheckCircle2
        : Info;

  const role = variant === 'error' ? 'alert' : 'status';

  return (
    <div
      role={role}
      className={cn('flex gap-3 rounded-lg border px-4 py-3 text-sm', styles, className)}
      {...props}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {title ? <p className="font-semibold">{title}</p> : null}
        <div>{children}</div>
      </div>
    </div>
  );
}
