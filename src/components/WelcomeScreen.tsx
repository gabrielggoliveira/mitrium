import { open as openDialog } from '@tauri-apps/plugin-dialog';
import { Clock, DownloadCloud, FolderGit2, GitBranch, X } from 'lucide-react';
import { useState } from 'react';

import { CloneDialog } from '@/components/CloneDialog';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { relativeTime } from '@/lib/format';
import { useRepositoryStore } from '@/stores/repositoryStore';

/** Landing screen for opening, cloning and reopening repositories. */
export function WelcomeScreen(): JSX.Element {
  const recents = useRepositoryStore((state) => state.recents);
  const open = useRepositoryStore((state) => state.open);
  const forget = useRepositoryStore((state) => state.forget);
  const loading = useRepositoryStore((state) => state.loading);
  const error = useRepositoryStore((state) => state.error);
  const [cloneOpen, setCloneOpen] = useState(false);

  const openFromDialog = async (): Promise<void> => {
    const selected = await openDialog({ directory: true, multiple: false });
    if (typeof selected === 'string') {
      await open(selected);
    }
  };

  return (
    <div className="flex h-full w-full items-center justify-center p-8">
      <div className="w-full max-w-2xl">
        <div className="mb-8 flex items-center gap-3">
          <GitBranch className="h-9 w-9 text-primary" />
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Mitrium</h1>
            <p className="text-sm text-muted-foreground">
              A desktop Git repository manager
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Button
            size="lg"
            className="h-20 flex-col gap-1"
            onClick={() => void openFromDialog()}
            disabled={loading}
          >
            <FolderGit2 className="h-6 w-6" />
            Open repository
          </Button>
          <Button
            size="lg"
            variant="secondary"
            className="h-20 flex-col gap-1"
            onClick={() => setCloneOpen(true)}
            disabled={loading}
          >
            <DownloadCloud className="h-6 w-6" />
            Clone repository
          </Button>
        </div>

        {loading ? (
          <div className="mt-4 flex justify-center">
            <Spinner label="Opening repository…" />
          </div>
        ) : null}

        {error ? (
          <p className="mt-4 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        ) : null}

        <div className="mt-8">
          <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-muted-foreground">
            <Clock className="h-4 w-4" /> Recent repositories
          </h2>
          {recents.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No recent repositories yet.
            </p>
          ) : (
            <ul className="divide-y divide-border overflow-hidden rounded-md border border-border">
              {recents.map((repo) => (
                <li
                  key={repo.path}
                  className="group flex items-center justify-between gap-2 px-3 py-2 hover:bg-accent"
                >
                  <button
                    type="button"
                    className="flex min-w-0 flex-1 flex-col items-start text-left"
                    onClick={() => void open(repo.path)}
                    disabled={loading}
                  >
                    <span className="truncate text-sm font-medium">
                      {repo.name}
                    </span>
                    <span className="w-full truncate text-xs text-muted-foreground">
                      {repo.path}
                    </span>
                  </button>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {relativeTime(repo.lastOpened)}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 opacity-0 group-hover:opacity-100"
                    onClick={() => void forget(repo.path)}
                    aria-label={`Remove ${repo.name} from recents`}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <CloneDialog open={cloneOpen} onClose={() => setCloneOpen(false)} />
    </div>
  );
}
