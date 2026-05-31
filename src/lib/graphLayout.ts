/**
 * Lane assignment for the commit graph.
 *
 * Given commits in topological order (newest first) the layout assigns each
 * commit a column ("lane") so that a commit's first parent continues in the
 * same lane, merges branch into new lanes, and unrelated history occupies
 * distinct columns. Edges to parents are emitted for the SVG renderer.
 *
 * The algorithm keeps a list of "active lanes"; each lane reserves the commit
 * id expected to appear there next. This is the standard approach used by Git
 * GUIs and runs in O(commits x lanes).
 */
import type { GraphCommit } from '@/types/git';

/** A commit positioned on the graph grid. */
export interface LaidOutCommit {
  commit: GraphCommit;
  row: number;
  column: number;
  /** Palette index used for the node and its outgoing lane. */
  color: number;
}

/** A connection from a commit to one of its parents. */
export interface GraphEdge {
  fromRow: number;
  fromColumn: number;
  toRow: number;
  toColumn: number;
  color: number;
}

/** The complete laid-out graph. */
export interface GraphLayout {
  nodes: LaidOutCommit[];
  edges: GraphEdge[];
  /** Total number of columns used (graph width in lanes). */
  columnCount: number;
}

function firstFreeLane(lanes: (string | null)[]): number {
  const index = lanes.indexOf(null);
  return index === -1 ? lanes.length : index;
}

/**
 * Compute the lane layout for an ordered list of commits.
 *
 * @param commits Commits ordered newest-first (as returned by the backend).
 */
export function layoutGraph(commits: GraphCommit[]): GraphLayout {
  const lanes: (string | null)[] = [];
  const colorOf = new Map<string, number>();
  const columnOf = new Map<string, number>();
  const rowOf = new Map<string, number>();
  const nodes: LaidOutCommit[] = [];
  let nextColor = 0;
  let maxColumns = 0;

  commits.forEach((commit, row) => {
    let column = lanes.indexOf(commit.id);
    if (column === -1) {
      column = firstFreeLane(lanes);
      lanes[column] = commit.id;
    }
    if (!colorOf.has(commit.id)) {
      colorOf.set(commit.id, nextColor);
      nextColor += 1;
    }
    const color = colorOf.get(commit.id) ?? 0;

    nodes.push({ commit, row, column, color });
    columnOf.set(commit.id, column);
    rowOf.set(commit.id, row);

    const [firstParent, ...otherParents] = commit.parents;

    if (firstParent === undefined) {
      lanes[column] = null;
    } else {
      lanes[column] = firstParent;
      if (!colorOf.has(firstParent)) {
        colorOf.set(firstParent, color);
      }
      for (const parent of otherParents) {
        if (!lanes.includes(parent)) {
          const newColumn = firstFreeLane(lanes);
          lanes[newColumn] = parent;
          if (!colorOf.has(parent)) {
            colorOf.set(parent, nextColor);
            nextColor += 1;
          }
        }
      }
    }

    // Collapse any other lanes that were also reserving this commit.
    for (let i = 0; i < lanes.length; i += 1) {
      if (i !== column && lanes[i] === commit.id) {
        lanes[i] = null;
      }
    }

    maxColumns = Math.max(maxColumns, lanes.length);
  });

  const edges: GraphEdge[] = [];
  for (const node of nodes) {
    for (const parentId of node.commit.parents) {
      const toRow = rowOf.get(parentId);
      const toColumn = columnOf.get(parentId);
      if (toRow === undefined || toColumn === undefined) {
        // Parent is outside the loaded window; skip its edge.
        continue;
      }
      edges.push({
        fromRow: node.row,
        fromColumn: node.column,
        toRow,
        toColumn,
        color: colorOf.get(parentId) ?? node.color,
      });
    }
  }

  return { nodes, edges, columnCount: Math.max(maxColumns, 1) };
}
