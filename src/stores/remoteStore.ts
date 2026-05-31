/**
 * Store for remote operations (fetch, pull, push) and their live progress.
 *
 * Subscribes once to the backend `remote-progress` event so the UI can show a
 * progress indicator while a transfer is running.
 */
import { listen, type UnlistenFn } from '@tauri-apps/api/event';
import { create } from 'zustand';

import {
  errorMessage,
  fetchRemote,
  listRemotes,
  pullRemote,
  pushRemote,
} from '@/lib/tauri';
import type { RemoteProgress } from '@/types/git';

import { useBranchStore } from './branchStore';
import { useGraphStore } from './graphStore';
import { useRepositoryStore } from './repositoryStore';
import { useStatusStore } from './statusStore';

const PROGRESS_EVENT = 'remote-progress';

/** The remote operation currently running, if any. */
export type RemoteOperation = 'fetch' | 'pull' | 'push';

/** Shape of the remote store state and actions. */
export interface RemoteState {
  remotes: string[];
  selectedRemote: string | null;
  running: RemoteOperation | null;
  progress: RemoteProgress | null;
  message: string | null;
  error: string | null;
  /** Subscribe to progress events and load the remote list. */
  init: () => Promise<void>;
  /** Stop listening for progress events. */
  dispose: () => void;
  /** Choose which remote subsequent operations target. */
  selectRemote: (remote: string) => void;
  /** Fetch from the selected remote. */
  fetch: () => Promise<void>;
  /** Pull from the selected remote. */
  pull: () => Promise<void>;
  /** Push the current branch to the selected remote. */
  push: () => Promise<void>;
}

let unlisten: UnlistenFn | null = null;

async function refreshViews(): Promise<void> {
  await Promise.all([
    useGraphStore.getState().load(),
    useBranchStore.getState().load(),
    useStatusStore.getState().load(),
    useRepositoryStore.getState().refresh(),
  ]);
}

export const useRemoteStore = create<RemoteState>((set, get) => ({
  remotes: [],
  selectedRemote: null,
  running: null,
  progress: null,
  message: null,
  error: null,

  init: async () => {
    if (!unlisten) {
      unlisten = await listen<RemoteProgress>(PROGRESS_EVENT, (event) => {
        set({ progress: event.payload });
      });
    }
    try {
      const remotes = await listRemotes();
      set((state) => ({
        remotes,
        selectedRemote:
          state.selectedRemote && remotes.includes(state.selectedRemote)
            ? state.selectedRemote
            : (remotes.find((r) => r === 'origin') ?? remotes[0] ?? null),
      }));
    } catch (error) {
      set({ error: errorMessage(error) });
    }
  },

  dispose: () => {
    if (unlisten) {
      unlisten();
      unlisten = null;
    }
    set({ remotes: [], selectedRemote: null, progress: null, message: null });
  },

  selectRemote: (remote) => set({ selectedRemote: remote }),

  fetch: async () => {
    const remote = get().selectedRemote;
    if (!remote || get().running) {
      return;
    }
    set({ running: 'fetch', progress: null, error: null, message: null });
    try {
      const outcome = await fetchRemote(remote);
      set({ running: null, progress: null, message: outcome.message });
      await refreshViews();
    } catch (error) {
      set({ running: null, progress: null, error: errorMessage(error) });
    }
  },

  pull: async () => {
    const remote = get().selectedRemote;
    if (!remote || get().running) {
      return;
    }
    set({ running: 'pull', progress: null, error: null, message: null });
    try {
      const outcome = await pullRemote(remote);
      set({ running: null, progress: null, message: outcome.message });
      await refreshViews();
    } catch (error) {
      set({ running: null, progress: null, error: errorMessage(error) });
    }
  },

  push: async () => {
    const remote = get().selectedRemote;
    const branch = useRepositoryStore.getState().current?.currentBranch;
    if (!remote || get().running) {
      return;
    }
    if (!branch) {
      set({ error: 'Cannot push: no branch is checked out.' });
      return;
    }
    set({ running: 'push', progress: null, error: null, message: null });
    try {
      const outcome = await pushRemote(remote, branch);
      set({ running: null, progress: null, message: outcome.message });
      await refreshViews();
    } catch (error) {
      set({ running: null, progress: null, error: errorMessage(error) });
    }
  },
}));
