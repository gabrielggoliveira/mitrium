/** Store for the unified diff of the currently selected file. */
import { create } from 'zustand';

import { errorMessage, fileDiff, workingFileDiff } from '@/lib/tauri';
import type { FileDiff } from '@/types/git';

/** Shape of the diff store state and actions. */
export interface DiffState {
  diff: FileDiff | null;
  loading: boolean;
  error: string | null;
  /** Load the diff for `path` within commit `commitId`. */
  load: (commitId: string | null, path: string | null) => Promise<void>;
  /** Load the working-tree diff for `path` (staged or unstaged). */
  loadWorking: (path: string | null, staged: boolean) => Promise<void>;
}

export const useDiffStore = create<DiffState>((set) => ({
  diff: null,
  loading: false,
  error: null,

  load: async (commitId, path) => {
    if (!commitId || !path) {
      set({ diff: null, error: null, loading: false });
      return;
    }
    set({ loading: true, error: null });
    try {
      const diff = await fileDiff(commitId, path);
      set({ diff, loading: false });
    } catch (error) {
      set({ error: errorMessage(error), loading: false, diff: null });
    }
  },

  loadWorking: async (path, staged) => {
    if (!path) {
      set({ diff: null, error: null, loading: false });
      return;
    }
    set({ loading: true, error: null });
    try {
      const diff = await workingFileDiff(path, staged);
      set({ diff, loading: false });
    } catch (error) {
      set({ error: errorMessage(error), loading: false, diff: null });
    }
  },
}));
