/**
 * Global store for the active repository and the recent repositories list.
 */
import { create } from 'zustand';

import {
  loadRecentRepositories,
  recordRecentRepository,
  removeRecentRepository,
} from '@/lib/recentRepos';
import {
  cloneRepository,
  currentRepository,
  errorMessage,
  openRepository,
} from '@/lib/tauri';
import type { RecentRepository, RepositoryInfo } from '@/types/git';

/** Shape of the repository store state and actions. */
export interface RepositoryState {
  current: RepositoryInfo | null;
  recents: RecentRepository[];
  loading: boolean;
  error: string | null;
  /** Load persisted recents and any previously active repository. */
  initialize: () => Promise<void>;
  /** Open a local repository by path. */
  open: (path: string) => Promise<void>;
  /** Clone a remote repository. */
  clone: (args: {
    url: string;
    destination: string;
    username?: string;
    password?: string;
  }) => Promise<void>;
  /** Re-fetch information about the active repository (e.g. after checkout). */
  refresh: () => Promise<void>;
  /** Remove a repository from the recents list. */
  forget: (path: string) => Promise<void>;
  /** Close the active repository, returning to the welcome screen. */
  close: () => void;
  /** Clear the current error message. */
  clearError: () => void;
}

export const useRepositoryStore = create<RepositoryState>((set) => ({
  current: null,
  recents: [],
  loading: false,
  error: null,

  initialize: async () => {
    try {
      const [recents, current] = await Promise.all([
        loadRecentRepositories(),
        currentRepository(),
      ]);
      set({ recents, current });
    } catch (error) {
      set({ error: errorMessage(error) });
    }
  },

  open: async (path: string) => {
    set({ loading: true, error: null });
    try {
      const info = await openRepository(path);
      const recents = await recordRecentRepository({
        path: info.path,
        name: info.name,
      });
      set({ current: info, recents, loading: false });
    } catch (error) {
      set({ error: errorMessage(error), loading: false });
    }
  },

  clone: async (args) => {
    set({ loading: true, error: null });
    try {
      const info = await cloneRepository(args);
      const recents = await recordRecentRepository({
        path: info.path,
        name: info.name,
      });
      set({ current: info, recents, loading: false });
    } catch (error) {
      set({ error: errorMessage(error), loading: false });
    }
  },

  refresh: async () => {
    try {
      const info = await currentRepository();
      set({ current: info });
    } catch (error) {
      set({ error: errorMessage(error) });
    }
  },

  forget: async (path: string) => {
    try {
      const recents = await removeRecentRepository(path);
      set({ recents });
    } catch (error) {
      set({ error: errorMessage(error) });
    }
  },

  close: () => set({ current: null }),
  clearError: () => set({ error: null }),
}));
