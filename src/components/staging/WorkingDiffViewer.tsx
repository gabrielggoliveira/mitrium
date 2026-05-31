import { useEffect } from 'react';

import { DiffView } from '@/components/diff/DiffView';
import { useDiffStore } from '@/stores/diffStore';
import { useStatusStore } from '@/stores/statusStore';

/** Diff viewer bound to the file selected in the staging area. */
export function WorkingDiffViewer(): JSX.Element {
  const selected = useStatusStore((state) => state.selected);
  const diff = useDiffStore((state) => state.diff);
  const loading = useDiffStore((state) => state.loading);
  const error = useDiffStore((state) => state.error);
  const loadWorking = useDiffStore((state) => state.loadWorking);

  const path = selected?.path ?? null;
  const staged = selected?.staged ?? false;

  useEffect(() => {
    void loadWorking(path, staged);
  }, [path, staged, loadWorking]);

  return (
    <DiffView
      diff={diff}
      loading={loading}
      error={error}
      emptyMessage="Select a changed file to view its diff."
    />
  );
}
