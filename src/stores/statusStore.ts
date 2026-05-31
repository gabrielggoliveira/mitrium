/**
 * Store for the staging area: working directory status, the commit message,
 * the file currently selected for diffing, and stage/unstage/commit actions.
 */
import { create } from 'zustand';

import {
  commitChanges,
  errorMessage,
  stageAll,
  stageFile,
  unstageAll,
  unstageFile,
  workingStatus,
} from '@/lib/tauri';
import type { WorkingStatus } from '@/types/git';

import { useBranchStore } from './branchStore';
import { useGraphStore } from './graphStore';

/** Identifies a file selected within the staging area. */
export interface SelectedWorkingFile {
  path: string;
  staged: boolean;
}

/** Shape of the staging store state and actions. */
export interface StatusState {
  status: WorkingStatus;
  message: string;
  selected: SelectedWorkingFile | null;
  loading: boolean;
  committing: boolean;
  error: string | null;
  /** Reload the working directory status. */
  load: () => Promise<void>;
  /** Set the commit message. */
  setMessage: (message: string) => void;
  /** Select a file (staged or unstaged) for the diff viewer. */
  select: (file: SelectedWorkingFile | null) => void;
  /** Stage a single file. */
  stage: (path: string) => Promise<void>;
  /** Unstage a single file. */
  unstage: (path: string) => Promise<void>;
  /** Stage every change. */
  stageAll: () => Promise<void>;
  /** Unstage every change. */
  unstageAll: () => Promise<void>;
  /** Commit the staged changes, returning whether it succeeded. */
  commit: () => Promise<boolean>;
}

const EMPTY_STATUS: WorkingStatus = { staged: [], unstaged: [] };

export const useStatusStore = create<StatusState>((set, get) => ({
  status: EMPTY_STATUS,
  message: '',
  selected: null,
  loading: false,
  committing: false,
  error: null,

  load: async () => {
    set({ loading: true, error: null });
    try {
      const status = await workingStatus();
      set((state) => {
        // Drop the selection if the file no longer has changes.
        const stillPresent =
          state.selected &&
          (state.selected.staged ? status.staged : status.unstaged).some(
            (entry) => entry.path === state.selected?.path,
          );
        return {
          status,
          loading: false,
          selected: stillPresent ? state.selected : null,
        };
      });
    } catch (error) {
      set({ error: errorMessage(error), loading: false });
    }
  },

  setMessage: (message) => set({ message }),
  select: (selected) => set({ selected }),

  stage: async (path) => {
    set({ error: null });
    try {
      await stageFile(path);
      await get().load();
    } catch (error) {
      set({ error: errorMessage(error) });
    }
  },

  unstage: async (path) => {
    set({ error: null });
    try {
      await unstageFile(path);
      await get().load();
    } catch (error) {
      set({ error: errorMessage(error) });
    }
  },

  stageAll: async () => {
    set({ error: null });
    try {
      await stageAll();
      await get().load();
    } catch (error) {
      set({ error: errorMessage(error) });
    }
  },

  unstageAll: async () => {
    set({ error: null });
    try {
      await unstageAll();
      await get().load();
    } catch (error) {
      set({ error: errorMessage(error) });
    }
  },

  commit: async () => {
    const message = get().message.trim();
    if (message.length === 0) {
      set({ error: 'Enter a commit message.' });
      return false;
    }
    set({ committing: true, error: null });
    try {
      await commitChanges(message);
      set({ message: '', committing: false, selected: null });
      await get().load();
      await Promise.all([
        useGraphStore.getState().load(),
        useBranchStore.getState().load(),
      ]);
      return true;
    } catch (error) {
      set({ error: errorMessage(error), committing: false });
      return false;
    }
  },
}));
