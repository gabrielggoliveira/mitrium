/**
 * Store for branch listing and mutations. Branch-changing actions refresh the
 * branch list, the commit graph and the active repository info so the whole UI
 * stays consistent.
 */
import { create } from 'zustand';

import {
  checkoutBranch,
  createBranch,
  deleteBranch,
  errorMessage,
  listBranches,
  renameBranch,
} from '@/lib/tauri';
import type { BranchInfo } from '@/types/git';

import { useGraphStore } from './graphStore';
import { useRepositoryStore } from './repositoryStore';

/** Shape of the branch store state and actions. */
export interface BranchState {
  branches: BranchInfo[];
  loading: boolean;
  error: string | null;
  /** Reload the branch list for the active repository. */
  load: () => Promise<void>;
  /** Create a branch, optionally from a revspec/commit target. */
  create: (name: string, target?: string) => Promise<boolean>;
  /** Rename a local branch. */
  rename: (oldName: string, newName: string) => Promise<boolean>;
  /** Delete a local branch. */
  remove: (name: string) => Promise<boolean>;
  /** Check out a branch. */
  checkout: (name: string) => Promise<boolean>;
}

async function refreshRelatedViews(): Promise<void> {
  await Promise.all([
    useGraphStore.getState().load(),
    useRepositoryStore.getState().refresh(),
  ]);
}

export const useBranchStore = create<BranchState>((set, get) => ({
  branches: [],
  loading: false,
  error: null,

  load: async () => {
    set({ loading: true, error: null });
    try {
      const branches = await listBranches();
      set({ branches, loading: false });
    } catch (error) {
      set({ error: errorMessage(error), loading: false });
    }
  },

  create: async (name, target) => {
    set({ error: null });
    try {
      await createBranch(name, target);
      await get().load();
      await useGraphStore.getState().load();
      return true;
    } catch (error) {
      set({ error: errorMessage(error) });
      return false;
    }
  },

  rename: async (oldName, newName) => {
    set({ error: null });
    try {
      await renameBranch(oldName, newName);
      await get().load();
      await refreshRelatedViews();
      return true;
    } catch (error) {
      set({ error: errorMessage(error) });
      return false;
    }
  },

  remove: async (name) => {
    set({ error: null });
    try {
      await deleteBranch(name);
      await get().load();
      await useGraphStore.getState().load();
      return true;
    } catch (error) {
      set({ error: errorMessage(error) });
      return false;
    }
  },

  checkout: async (name) => {
    set({ error: null });
    try {
      await checkoutBranch(name);
      await get().load();
      await refreshRelatedViews();
      return true;
    } catch (error) {
      set({ error: errorMessage(error) });
      return false;
    }
  },
}));
