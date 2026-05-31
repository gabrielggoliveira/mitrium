import { Loader2 } from 'lucide-react';

import { cn } from '@/lib/utils';

/** Props for the {@link Spinner} component. */
export interface SpinnerProps {
  className?: string;
  label?: string;
}

/** Animated loading indicator. */
export function Spinner({ className, label }: SpinnerProps): JSX.Element {
  return (
    <span className="inline-flex items-center gap-2" role="status">
      <Loader2 className={cn('h-4 w-4 animate-spin', className)} />
      {label ? <span className="text-sm">{label}</span> : null}
      <span className="sr-only">Loading</span>
    </span>
  );
}
