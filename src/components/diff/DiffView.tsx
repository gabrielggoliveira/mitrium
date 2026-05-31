import { Fragment } from 'react';

import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';
import type { DiffLine, FileDiff } from '@/types/git';

const LINE_STYLES: Record<DiffLine['kind'], string> = {
  addition: 'bg-success/10',
  deletion: 'bg-destructive/10',
  context: '',
};

const LINE_PREFIX: Record<DiffLine['kind'], string> = {
  addition: '+',
  deletion: '-',
  context: ' ',
};

const PREFIX_COLOR: Record<DiffLine['kind'], string> = {
  addition: 'text-success',
  deletion: 'text-destructive',
  context: 'text-muted-foreground',
};

function gutter(value: number | null): string {
  return value === null ? '' : String(value);
}

function DiffLineRow({ line }: { line: DiffLine }): JSX.Element {
  return (
    <tr className={cn('leading-5', LINE_STYLES[line.kind])}>
      <td className="select-none px-2 text-right font-mono text-[11px] text-muted-foreground/60">
        {gutter(line.oldLineno)}
      </td>
      <td className="select-none px-2 text-right font-mono text-[11px] text-muted-foreground/60">
        {gutter(line.newLineno)}
      </td>
      <td
        className={cn(
          'select-none pl-2 pr-1 font-mono text-xs',
          PREFIX_COLOR[line.kind],
        )}
      >
        {LINE_PREFIX[line.kind]}
      </td>
      <td className="w-full whitespace-pre-wrap break-all pr-3 font-mono text-xs">
        {line.content || ' '}
      </td>
    </tr>
  );
}

/** Props for {@link DiffView}. */
export interface DiffViewProps {
  diff: FileDiff | null;
  loading: boolean;
  error: string | null;
  emptyMessage: string;
}

/** Presentational unified-diff renderer driven entirely by its props. */
export function DiffView({
  diff,
  loading,
  error,
  emptyMessage,
}: DiffViewProps): JSX.Element {
  if (loading && !diff) {
    return (
      <div className="flex h-full items-center justify-center">
        <Spinner label="Loading diff…" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-full items-center justify-center p-4 text-sm text-destructive">
        {error}
      </div>
    );
  }

  if (!diff) {
    return (
      <div className="flex h-full items-center justify-center p-4 text-sm text-muted-foreground">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 items-center gap-2 border-b border-border px-3 py-1.5">
        <span className="truncate font-mono text-xs">
          {diff.oldPath ? `${diff.oldPath} → ${diff.path}` : diff.path}
        </span>
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        {diff.isBinary ? (
          <p className="p-4 text-sm text-muted-foreground">
            Binary file — no textual diff available.
          </p>
        ) : diff.hunks.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">
            No changes to display.
          </p>
        ) : (
          <table className="w-full border-collapse">
            <tbody>
              {diff.hunks.map((hunk, hunkIndex) => (
                <Fragment key={`hunk-${hunkIndex}`}>
                  <tr className="bg-muted/40">
                    <td
                      colSpan={4}
                      className="px-3 py-0.5 font-mono text-[11px] text-muted-foreground"
                    >
                      {hunk.header}
                    </td>
                  </tr>
                  {hunk.lines.map((line, lineIndex) => (
                    <DiffLineRow
                      key={`hunk-${hunkIndex}-line-${lineIndex}`}
                      line={line}
                    />
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
