/**
 * Store for the currently inspected commit's details and the file selected
 * within it (used to drive the diff viewer).
 */
import { create } from 'zustand';

import { commitDetails, errorMessage } from '@/lib/tauri';
import type { CommitDetail } from '@/types/git';

/** Shape of the commit detail store state and actions. */
export interface CommitState {
  detail: CommitDetail | null;
  selectedPath: string | null;
  loading: boolean;
  error: string | null;
  /** Load details for a commit id (clears with `null`). */
  load: (id: string | null) => Promise<void>;
  /** Select a changed file path within the loaded commit. */
  selectPath: (path: string | null) => void;
}

export const useCommitStore = create<CommitState>((set) => ({
  detail: null,
  selectedPath: null,
  loading: false,
  error: null,

  load: async (id) => {
    if (id === null) {
      set({ detail: null, selectedPath: null, error: null, loading: false });
      return;
    }
    set({ loading: true, error: null });
    try {
      const detail = await commitDetails(id);
      set({
        detail,
        loading: false,
        selectedPath: detail.files[0]?.path ?? null,
      });
    } catch (error) {
      set({ error: errorMessage(error), loading: false, detail: null });
    }
  },

  selectPath: (path) => set({ selectedPath: path }),
}));
