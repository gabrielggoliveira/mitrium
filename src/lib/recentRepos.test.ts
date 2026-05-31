import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { RecentRepository } from '@/types/git';

const state: { data: RecentRepository[] } = { data: [] };

const mockStore = {
  get: vi.fn(async () => state.data),
  set: vi.fn(async (_key: string, value: RecentRepository[]) => {
    state.data = value;
  }),
  save: vi.fn(async () => undefined),
};

vi.mock('@tauri-apps/plugin-store', () => ({
  load: vi.fn(async () => mockStore),
}));

import {
  loadRecentRepositories,
  normalizeRecents,
  recordRecentRepository,
  removeRecentRepository,
} from './recentRepos';

describe('normalizeRecents', () => {
  it('orders newest first and caps the list at 15', () => {
    const entries: RecentRepository[] = Array.from({ length: 20 }, (_, i) => ({
      path: `/repo/${i}`,
      name: `repo-${i}`,
      lastOpened: i,
    }));
    const result = normalizeRecents(entries);
    expect(result).toHaveLength(15);
    expect(result[0]?.lastOpened).toBe(19);
    expect(result[14]?.lastOpened).toBe(5);
  });
});

describe('recentRepos store', () => {
  beforeEach(() => {
    state.data = [];
    vi.clearAllMocks();
  });

  it('records a repository and returns it at the front', async () => {
    const result = await recordRecentRepository({
      path: '/a',
      name: 'a',
    });
    expect(result).toHaveLength(1);
    expect(result[0]?.path).toBe('/a');
    expect(mockStore.save).toHaveBeenCalled();
  });

  it('deduplicates by path, keeping the most recent entry', async () => {
    await recordRecentRepository({ path: '/a', name: 'a' });
    await recordRecentRepository({ path: '/b', name: 'b' });
    const result = await recordRecentRepository({ path: '/a', name: 'a' });
    expect(result).toHaveLength(2);
    expect(result[0]?.path).toBe('/a');
  });

  it('loads persisted repositories newest first', async () => {
    state.data = [
      { path: '/old', name: 'old', lastOpened: 1 },
      { path: '/new', name: 'new', lastOpened: 2 },
    ];
    const result = await loadRecentRepositories();
    expect(result[0]?.path).toBe('/new');
  });

  it('removes a repository by path', async () => {
    state.data = [
      { path: '/a', name: 'a', lastOpened: 1 },
      { path: '/b', name: 'b', lastOpened: 2 },
    ];
    const result = await removeRecentRepository('/a');
    expect(result).toHaveLength(1);
    expect(result[0]?.path).toBe('/b');
  });
});
