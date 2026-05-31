import {
  ChevronLeft,
  GitBranch,
  GitCommitHorizontal,
  RefreshCw,
} from 'lucide-react';
import { useEffect, useState } from 'react';

import { BranchSidebar } from '@/components/branches/BranchSidebar';
import { CommitDetailsPanel } from '@/components/commit/CommitDetailsPanel';
import { DiffViewer } from '@/components/diff/DiffViewer';
import { CommitGraph } from '@/components/graph/CommitGraph';
import { RemoteBar } from '@/components/remote/RemoteBar';
import { StagingPanel } from '@/components/staging/StagingPanel';
import { WorkingDiffViewer } from '@/components/staging/WorkingDiffViewer';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useBranchStore } from '@/stores/branchStore';
import { useGraphStore } from '@/stores/graphStore';
import { useRepositoryStore } from '@/stores/repositoryStore';
import { useStatusStore } from '@/stores/statusStore';

type ViewMode = 'history' | 'changes';

/** Main repository workspace shown once a repository is active. */
export function Workspace(): JSX.Element {
  const current = useRepositoryStore((state) => state.current);
  const close = useRepositoryStore((state) => state.close);
  const loadGraph = useGraphStore((state) => state.load);
  const resetGraph = useGraphStore((state) => state.reset);
  const loadBranches = useBranchStore((state) => state.load);
  const loadStatus = useStatusStore((state) => state.load);
  const loading = useGraphStore((state) => state.loading);
  const [mode, setMode] = useState<ViewMode>('history');

  const repoPath = current?.path;

  useEffect(() => {
    if (repoPath) {
      void loadGraph();
      void loadBranches();
    }
    return () => resetGraph();
  }, [repoPath, loadGraph, loadBranches, resetGraph]);

  if (!current) {
    return <></>;
  }

  const refresh = (): void => {
    void loadGraph();
    void loadBranches();
    void loadStatus();
  };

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

        <div className="ml-4 flex items-center gap-1 rounded-md border border-border p-0.5">
          <button
            type="button"
            className={cn(
              'flex items-center gap-1 rounded px-2 py-1 text-xs',
              mode === 'history'
                ? 'bg-secondary text-secondary-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
            onClick={() => setMode('history')}
          >
            <GitBranch className="h-3.5 w-3.5" /> History
          </button>
          <button
            type="button"
            className={cn(
              'flex items-center gap-1 rounded px-2 py-1 text-xs',
              mode === 'changes'
                ? 'bg-secondary text-secondary-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
            onClick={() => setMode('changes')}
          >
            <GitCommitHorizontal className="h-3.5 w-3.5" /> Changes
          </button>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <RemoteBar />
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={refresh}
          disabled={loading}
          aria-label="Refresh"
        >
          <RefreshCw className={loading ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
        </Button>
      </header>

      <div className="flex min-h-0 flex-1">
        <aside className="w-64 shrink-0 border-r border-border">
          <BranchSidebar />
        </aside>

        {mode === 'history' ? (
          <>
            <main className="flex min-w-0 flex-1 flex-col">
              <div className="min-h-0 flex-[3] border-b border-border">
                <CommitGraph />
              </div>
              <div className="min-h-0 flex-[2]">
                <DiffViewer />
              </div>
            </main>
            <aside className="w-96 shrink-0 border-l border-border">
              <CommitDetailsPanel />
            </aside>
          </>
        ) : (
          <>
            <aside className="w-96 shrink-0 border-r border-border">
              <StagingPanel />
            </aside>
            <main className="min-w-0 flex-1">
              <WorkingDiffViewer />
            </main>
          </>
        )}
      </div>
    </div>
  );
}
