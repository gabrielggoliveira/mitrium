import { useEffect } from 'react';

import { FileChangeList } from '@/components/changes/FileChangeList';
import { Spinner } from '@/components/ui/spinner';
import { formatDateTime } from '@/lib/format';
import { useCommitStore } from '@/stores/commitStore';
import { useGraphStore } from '@/stores/graphStore';

/** Panel showing metadata and changed files for the selected commit. */
export function CommitDetailsPanel(): JSX.Element {
  const selectedId = useGraphStore((state) => state.selectedId);
  const detail = useCommitStore((state) => state.detail);
  const loading = useCommitStore((state) => state.loading);
  const error = useCommitStore((state) => state.error);
  const selectedPath = useCommitStore((state) => state.selectedPath);
  const load = useCommitStore((state) => state.load);
  const selectPath = useCommitStore((state) => state.selectPath);

  useEffect(() => {
    void load(selectedId);
  }, [selectedId, load]);

  if (loading && !detail) {
    return (
      <div className="flex h-full items-center justify-center">
        <Spinner label="Loading commit…" />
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

  if (!detail) {
    return (
      <div className="flex h-full items-center justify-center p-4 text-sm text-muted-foreground">
        Select a commit to see its details.
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="shrink-0 space-y-2 border-b border-border p-3">
        <p className="text-sm font-semibold leading-snug">{detail.summary}</p>
        {detail.body ? (
          <pre className="whitespace-pre-wrap font-sans text-xs text-muted-foreground">
            {detail.body}
          </pre>
        ) : null}
        <dl className="grid grid-cols-[auto,1fr] gap-x-3 gap-y-1 text-xs">
          <dt className="text-muted-foreground">Commit</dt>
          <dd className="truncate font-mono">{detail.id}</dd>
          <dt className="text-muted-foreground">Author</dt>
          <dd className="truncate">
            {detail.authorName} &lt;{detail.authorEmail}&gt;
          </dd>
          <dt className="text-muted-foreground">Date</dt>
          <dd>{formatDateTime(detail.authorTimestampMs)}</dd>
          {detail.parents.length > 0 ? (
            <>
              <dt className="text-muted-foreground">
                Parent{detail.parents.length > 1 ? 's' : ''}
              </dt>
              <dd className="space-y-0.5 font-mono">
                {detail.parents.map((parent) => (
                  <div key={parent} className="truncate">
                    {parent.slice(0, 10)}
                  </div>
                ))}
              </dd>
            </>
          ) : null}
        </dl>
      </div>

      <div className="flex shrink-0 items-center justify-between px-3 py-1.5 text-xs text-muted-foreground">
        <span>
          {detail.files.length} file{detail.files.length === 1 ? '' : 's'}{' '}
          changed
        </span>
        <span className="font-mono">
          <span className="text-success">+{detail.totalInsertions}</span>{' '}
          <span className="text-destructive">-{detail.totalDeletions}</span>
        </span>
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        <FileChangeList
          files={detail.files}
          selectedPath={selectedPath}
          onSelect={selectPath}
        />
      </div>
    </div>
  );
}
