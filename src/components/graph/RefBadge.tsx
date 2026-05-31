import { GitBranch, Tag } from 'lucide-react';

import { cn } from '@/lib/utils';
import type { RefLabel } from '@/types/git';

const KIND_STYLES: Record<RefLabel['kind'], string> = {
  localBranch:
    'border-primary/50 bg-primary/15 text-primary-foreground/90 text-primary',
  remoteBranch: 'border-purple-500/50 bg-purple-500/15 text-purple-400',
  tag: 'border-amber-500/50 bg-amber-500/15 text-amber-400',
  head: 'border-success/60 bg-success/20 text-success',
};

/** Props for {@link RefBadge}. */
export interface RefBadgeProps {
  label: RefLabel;
}

/** Small pill rendering a branch, remote-tracking branch or tag name. */
export function RefBadge({ label }: RefBadgeProps): JSX.Element {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium leading-none',
        KIND_STYLES[label.kind],
        label.isHead && 'ring-1 ring-success',
      )}
      title={label.name}
    >
      {label.kind === 'tag' ? (
        <Tag className="h-2.5 w-2.5" />
      ) : (
        <GitBranch className="h-2.5 w-2.5" />
      )}
      {label.name}
    </span>
  );
}
