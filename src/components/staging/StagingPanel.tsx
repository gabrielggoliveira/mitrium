import { Minus, MinusSquare, Plus, PlusSquare } from 'lucide-react';
import { useEffect } from 'react';

import { FILE_STATUS_META } from '@/components/changes/fileStatus';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { useStatusStore } from '@/stores/statusStore';
import type { StatusEntry } from '@/types/git';

interface StagingRowProps {
  entry: StatusEntry;
  staged: boolean;
  active: boolean;
  onSelect: () => void;
  onToggle: () => void;
}

function StagingRow({
  entry,
  staged,
  active,
  onSelect,
  onToggle,
}: StagingRowProps): JSX.Element {
  const meta = FILE_STATUS_META[entry.status];
  return (
    <li
      className={cn(
        'group flex items-center gap-2 px-3 py-1 hover:bg-accent',
        active && 'bg-accent',
      )}
    >
      <button
        type="button"
        className="flex min-w-0 flex-1 items-center gap-2 text-left"
        onClick={onSelect}
        title={entry.oldPath ? `${entry.oldPath} → ${entry.path}` : entry.path}
      >
        <span
          className={cn('w-3 shrink-0 font-mono text-xs', meta.className)}
          aria-label={meta.label}
        >
          {meta.letter}
        </span>
        <span className="min-w-0 flex-1 truncate font-mono text-xs">
          {entry.path}
        </span>
      </button>
      <Button
        variant="ghost"
        size="icon"
        className="h-6 w-6 shrink-0 opacity-0 group-hover:opacity-100"
        onClick={onToggle}
        aria-label={`${staged ? 'Unstage' : 'Stage'} ${entry.path}`}
      >
        {staged ? (
          <Minus className="h-3.5 w-3.5" />
        ) : (
          <Plus className="h-3.5 w-3.5" />
        )}
      </Button>
    </li>
  );
}

/** Staging area: lists working changes and commits the staged set. */
export function StagingPanel(): JSX.Element {
  const status = useStatusStore((state) => state.status);
  const message = useStatusStore((state) => state.message);
  const selected = useStatusStore((state) => state.selected);
  const loading = useStatusStore((state) => state.loading);
  const committing = useStatusStore((state) => state.committing);
  const error = useStatusStore((state) => state.error);
  const load = useStatusStore((state) => state.load);
  const setMessage = useStatusStore((state) => state.setMessage);
  const select = useStatusStore((state) => state.select);
  const stage = useStatusStore((state) => state.stage);
  const unstage = useStatusStore((state) => state.unstage);
  const stageAllFiles = useStatusStore((state) => state.stageAll);
  const unstageAllFiles = useStatusStore((state) => state.unstageAll);
  const commit = useStatusStore((state) => state.commit);

  useEffect(() => {
    void load();
  }, [load]);

  const hasStaged = status.staged.length > 0;

  return (
    <div className="flex h-full flex-col">
      {loading && status.staged.length === 0 && status.unstaged.length === 0 ? (
        <div className="flex flex-1 items-center justify-center">
          <Spinner label="Loading changes…" />
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-auto">
          <div className="flex items-center justify-between px-3 py-1.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Unstaged ({status.unstaged.length})
            </span>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 gap-1 px-2 text-xs"
              disabled={status.unstaged.length === 0}
              onClick={() => void stageAllFiles()}
            >
              <PlusSquare className="h-3.5 w-3.5" /> Stage all
            </Button>
          </div>
          {status.unstaged.length === 0 ? (
            <p className="px-3 pb-2 text-xs text-muted-foreground">
              No unstaged changes.
            </p>
          ) : (
            <ul>
              {status.unstaged.map((entry) => (
                <StagingRow
                  key={`unstaged-${entry.path}`}
                  entry={entry}
                  staged={false}
                  active={
                    selected?.path === entry.path && selected.staged === false
                  }
                  onSelect={() => select({ path: entry.path, staged: false })}
                  onToggle={() => void stage(entry.path)}
                />
              ))}
            </ul>
          )}

          <div className="mt-2 flex items-center justify-between px-3 py-1.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Staged ({status.staged.length})
            </span>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 gap-1 px-2 text-xs"
              disabled={!hasStaged}
              onClick={() => void unstageAllFiles()}
            >
              <MinusSquare className="h-3.5 w-3.5" /> Unstage all
            </Button>
          </div>
          {status.staged.length === 0 ? (
            <p className="px-3 pb-2 text-xs text-muted-foreground">
              No staged changes.
            </p>
          ) : (
            <ul>
              {status.staged.map((entry) => (
                <StagingRow
                  key={`staged-${entry.path}`}
                  entry={entry}
                  staged
                  active={
                    selected?.path === entry.path && selected.staged === true
                  }
                  onSelect={() => select({ path: entry.path, staged: true })}
                  onToggle={() => void unstage(entry.path)}
                />
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="shrink-0 space-y-2 border-t border-border p-3">
        {error ? (
          <p className="rounded border border-destructive/40 bg-destructive/10 px-2 py-1 text-xs text-destructive">
            {error}
          </p>
        ) : null}
        <Textarea
          placeholder="Commit message"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          rows={3}
        />
        <Button
          className="w-full"
          disabled={!hasStaged || committing || message.trim().length === 0}
          onClick={() => void commit()}
        >
          {committing ? <Spinner label="Committing…" /> : 'Commit'}
        </Button>
      </div>
    </div>
  );
}
