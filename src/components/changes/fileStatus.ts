import type { FileStatus } from '@/types/git';

/** Single-letter badge and color class for a file status. */
export const FILE_STATUS_META: Record<
  FileStatus,
  { letter: string; className: string; label: string }
> = {
  added: { letter: 'A', className: 'text-success', label: 'Added' },
  modified: { letter: 'M', className: 'text-amber-400', label: 'Modified' },
  deleted: { letter: 'D', className: 'text-destructive', label: 'Deleted' },
  renamed: { letter: 'R', className: 'text-blue-400', label: 'Renamed' },
  copied: { letter: 'C', className: 'text-blue-400', label: 'Copied' },
  typechange: {
    letter: 'T',
    className: 'text-purple-400',
    label: 'Type change',
  },
  other: { letter: '?', className: 'text-muted-foreground', label: 'Changed' },
};
