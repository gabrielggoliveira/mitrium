import { useEffect } from 'react';

import { DiffView } from '@/components/diff/DiffView';
import { useCommitStore } from '@/stores/commitStore';
import { useDiffStore } from '@/stores/diffStore';
import { useGraphStore } from '@/stores/graphStore';

/** Unified diff view for the selected file in the selected commit. */
export function DiffViewer(): JSX.Element {
  const selectedId = useGraphStore((state) => state.selectedId);
  const selectedPath = useCommitStore((state) => state.selectedPath);
  const diff = useDiffStore((state) => state.diff);
  const loading = useDiffStore((state) => state.loading);
  const error = useDiffStore((state) => state.error);
  const load = useDiffStore((state) => state.load);

  useEffect(() => {
    void load(selectedId, selectedPath);
  }, [selectedId, selectedPath, load]);

  return (
    <DiffView
      diff={diff}
      loading={loading}
      error={error}
      emptyMessage="Select a file to view its diff."
    />
  );
}
