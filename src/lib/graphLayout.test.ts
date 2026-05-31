import { describe, expect, it } from 'vitest';

import { layoutGraph } from './graphLayout';
import type { GraphCommit } from '@/types/git';

function commit(id: string, parents: string[]): GraphCommit {
  return {
    id,
    shortId: id.slice(0, 7),
    summary: `commit ${id}`,
    authorName: 'Test',
    authorEmail: 'test@example.com',
    timestampMs: 0,
    parents,
    refs: [],
  };
}

describe('layoutGraph', () => {
  it('places a linear history in a single column', () => {
    const commits = [commit('c', ['b']), commit('b', ['a']), commit('a', [])];
    const layout = layoutGraph(commits);
    expect(layout.columnCount).toBe(1);
    expect(layout.nodes.map((n) => n.column)).toEqual([0, 0, 0]);
    expect(layout.nodes.map((n) => n.row)).toEqual([0, 1, 2]);
  });

  it('keeps the first parent in the same lane and inherits its color', () => {
    const commits = [commit('b', ['a']), commit('a', [])];
    const layout = layoutGraph(commits);
    expect(layout.nodes[0]?.color).toBe(layout.nodes[1]?.color);
  });

  it('assigns a second lane for a divergent branch', () => {
    // Two tips (c and d) sharing a common ancestor a.
    const commits = [commit('c', ['a']), commit('d', ['a']), commit('a', [])];
    const layout = layoutGraph(commits);
    expect(layout.columnCount).toBeGreaterThanOrEqual(2);
    expect(layout.nodes[0]?.column).toBe(0);
    expect(layout.nodes[1]?.column).toBe(1);
    // The shared ancestor collapses back to a single column.
    expect(layout.nodes[2]?.column).toBe(0);
  });

  it('produces edges to every in-window parent', () => {
    const commits = [
      commit('m', ['a', 'b']),
      commit('a', ['base']),
      commit('b', ['base']),
      commit('base', []),
    ];
    const layout = layoutGraph(commits);
    // m -> a, m -> b, a -> base, b -> base
    expect(layout.edges).toHaveLength(4);
    const merge = layout.edges.filter((e) => e.fromRow === 0);
    expect(merge).toHaveLength(2);
  });

  it('skips edges to parents outside the loaded window', () => {
    const commits = [commit('only', ['missing-parent'])];
    const layout = layoutGraph(commits);
    expect(layout.edges).toHaveLength(0);
    expect(layout.nodes).toHaveLength(1);
  });

  it('handles an empty commit list', () => {
    const layout = layoutGraph([]);
    expect(layout.nodes).toHaveLength(0);
    expect(layout.columnCount).toBe(1);
  });
});
