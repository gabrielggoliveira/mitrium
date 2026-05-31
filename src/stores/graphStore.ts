/**
 * Store for the commit graph: the raw commits, the computed lane layout, the
 * currently selected commit, and loading/error state.
 */
import { create } from 'zustand';

import { layoutGraph, type GraphLayout } from '@/lib/graphLayout';
import { commitGraph, errorMessage } from '@/lib/tauri';
import type { GraphCommit } from '@/types/git';

const EMPTY_LAYOUT: GraphLayout = { nodes: [], edges: [], columnCount: 1 };

/** Shape of the graph store state and actions. */
export interface GraphState {
  commits: GraphCommit[];
  layout: GraphLayout;
  head: string | null;
  selectedId: string | null;
  loading: boolean;
  error: string | null;
  /** Load (or reload) the commit graph for the active repository. */
  load: () => Promise<void>;
  /** Select a commit by id (or clear with `null`). */
  select: (id: string | null) => void;
  /** Reset the graph to its empty state. */
  reset: () => void;
}

export const useGraphStore = create<GraphState>((set) => ({
  commits: [],
  layout: EMPTY_LAYOUT,
  head: null,
  selectedId: null,
  loading: false,
  error: null,

  load: async () => {
    set({ loading: true, error: null });
    try {
      const graph = await commitGraph();
      const layout = layoutGraph(graph.commits);
      set((state) => ({
        commits: graph.commits,
        layout,
        head: graph.head,
        loading: false,
        // Preserve a still-present selection, otherwise default to the tip.
        selectedId:
          state.selectedId &&
          graph.commits.some((c) => c.id === state.selectedId)
            ? state.selectedId
            : (graph.commits[0]?.id ?? null),
      }));
    } catch (error) {
      set({ error: errorMessage(error), loading: false });
    }
  },

  select: (id) => set({ selectedId: id }),
  reset: () =>
    set({
      commits: [],
      layout: EMPTY_LAYOUT,
      head: null,
      selectedId: null,
      error: null,
    }),
}));
