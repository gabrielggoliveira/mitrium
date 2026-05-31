/**
 * Persistence of the recent repositories list using the Tauri store plugin.
 *
 * The list is capped and ordered most-recent first. All access goes through a
 * lazily-initialized store handle so tests can mock `@tauri-apps/plugin-store`.
 */
import { load, type Store } from '@tauri-apps/plugin-store';

import type { RecentRepository } from '@/types/git';

const STORE_FILE = 'recent-repositories.json';
const STORE_KEY = 'repositories';
const MAX_ENTRIES = 15;

let storePromise: Promise<Store> | null = null;

function getStore(): Promise<Store> {
  if (!storePromise) {
    storePromise = load(STORE_FILE, { autoSave: true, defaults: {} });
  }
  return storePromise;
}

/** Sort newest first and clamp to the maximum retained entries. */
export function normalizeRecents(
  entries: RecentRepository[],
): RecentRepository[] {
  return [...entries]
    .sort((a, b) => b.lastOpened - a.lastOpened)
    .slice(0, MAX_ENTRIES);
}

/** Load the persisted recent repositories, newest first. */
export async function loadRecentRepositories(): Promise<RecentRepository[]> {
  const store = await getStore();
  const entries = (await store.get<RecentRepository[]>(STORE_KEY)) ?? [];
  return normalizeRecents(entries);
}

/**
 * Record a repository as recently opened. An existing entry for the same path
 * is moved to the front with an updated timestamp.
 */
export async function recordRecentRepository(
  repo: Pick<RecentRepository, 'path' | 'name'>,
): Promise<RecentRepository[]> {
  const store = await getStore();
  const existing = (await store.get<RecentRepository[]>(STORE_KEY)) ?? [];
  const withoutDuplicate = existing.filter((entry) => entry.path !== repo.path);
  const updated = normalizeRecents([
    { path: repo.path, name: repo.name, lastOpened: Date.now() },
    ...withoutDuplicate,
  ]);
  await store.set(STORE_KEY, updated);
  await store.save();
  return updated;
}

/** Remove a repository from the recent list by path. */
export async function removeRecentRepository(
  path: string,
): Promise<RecentRepository[]> {
  const store = await getStore();
  const existing = (await store.get<RecentRepository[]>(STORE_KEY)) ?? [];
  const updated = normalizeRecents(
    existing.filter((entry) => entry.path !== path),
  );
  await store.set(STORE_KEY, updated);
  await store.save();
  return updated;
}
