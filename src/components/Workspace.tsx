import { ChevronLeft, GitBranch, RefreshCw } from 'lucide-react';
import { useEffect } from 'react';

import { CommitGraph } from '@/components/graph/CommitGraph';
import { Button } from '@/components/ui/button';
import { useGraphStore } from '@/stores/graphStore';
import { useRepositoryStore } from '@/stores/repositoryStore';

/** Main repository workspace shown once a repository is active. */
export function Workspace(): JSX.Element {
  const current = useRepositoryStore((state) => state.current);
  const close = useRepositoryStore((state) => state.close);
  const loadGraph = useGraphStore((state) => state.load);
  const resetGraph = useGraphStore((state) => state.reset);
  const loading = useGraphStore((state) => state.loading);

  const repoPath = current?.path;

  useEffect(() => {
    if (repoPath) {
      void loadGraph();
    }
    return () => resetGraph();
  }, [repoPath, loadGraph, resetGraph]);

  if (!current) {
    return <></>;
  }

  return (
    <div className="flex h-full w-full flex-col">
      <header className="flex shrink-0 items-center gap-2 border-b border-border px-3 py-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={close}
          aria-label="Close repository"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <GitBranch className="h-4 w-4 text-primary" />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold leading-none">
            {current.name}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {current.currentBranch ??
              (current.headDetached ? 'detached HEAD' : 'no branch')}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="ml-auto"
          onClick={() => void loadGraph()}
          disabled={loading}
          aria-label="Refresh"
        >
          <RefreshCw className={loading ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
        </Button>
      </header>

      <main className="min-h-0 flex-1">
        <CommitGraph />
      </main>
    </div>
  );
}
