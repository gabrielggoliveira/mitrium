import { FILE_STATUS_META } from '@/components/changes/fileStatus';
import { cn } from '@/lib/utils';
import type { FileChange } from '@/types/git';

/** Props for {@link FileChangeList}. */
export interface FileChangeListProps {
  files: FileChange[];
  selectedPath: string | null;
  onSelect: (path: string) => void;
}

/** List of changed files with status badge and insertion/deletion counts. */
export function FileChangeList({
  files,
  selectedPath,
  onSelect,
}: FileChangeListProps): JSX.Element {
  if (files.length === 0) {
    return (
      <p className="px-3 py-2 text-xs text-muted-foreground">
        No file changes.
      </p>
    );
  }

  return (
    <ul className="text-sm">
      {files.map((file) => {
        const meta = FILE_STATUS_META[file.status];
        return (
          <li key={`${file.status}-${file.path}`}>
            <button
              type="button"
              onClick={() => onSelect(file.path)}
              className={cn(
                'flex w-full items-center gap-2 px-3 py-1 text-left hover:bg-accent',
                file.path === selectedPath && 'bg-accent',
              )}
              title={
                file.oldPath ? `${file.oldPath} → ${file.path}` : file.path
              }
            >
              <span
                className={cn('w-3 shrink-0 font-mono text-xs', meta.className)}
                aria-label={meta.label}
              >
                {meta.letter}
              </span>
              <span className="min-w-0 flex-1 truncate font-mono text-xs">
                {file.path}
              </span>
              {file.isBinary ? (
                <span className="shrink-0 text-[10px] text-muted-foreground">
                  binary
                </span>
              ) : (
                <span className="shrink-0 font-mono text-[10px]">
                  {file.insertions > 0 ? (
                    <span className="text-success">+{file.insertions}</span>
                  ) : null}{' '}
                  {file.deletions > 0 ? (
                    <span className="text-destructive">-{file.deletions}</span>
                  ) : null}
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
