/**
 * Typed wrappers around Tauri's `invoke` and a runtime guard for backend
 * errors. Every backend command is surfaced here so that components and stores
 * never call `invoke` with stringly-typed names.
 */
import { invoke } from '@tauri-apps/api/core';

import type {
  AppError,
  BranchInfo,
  CommitDetail,
  CommitGraph,
  ErrorKind,
  FileDiff,
  RepositoryInfo,
} from '@/types/git';

const ERROR_KINDS: readonly ErrorKind[] = [
  'notFound',
  'invalidPath',
  'authentication',
  'network',
  'conflict',
  'invalidInput',
  'git',
  'io',
  'internal',
];

/** Type guard recognizing a serialized backend {@link AppError}. */
export function isAppError(value: unknown): value is AppError {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.message === 'string' &&
    typeof candidate.kind === 'string' &&
    ERROR_KINDS.includes(candidate.kind as ErrorKind)
  );
}

/** Extract a human-readable message from any thrown backend error. */
export function errorMessage(error: unknown): string {
  if (isAppError(error)) {
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}

/** Open an existing local repository and make it active. */
export function openRepository(path: string): Promise<RepositoryInfo> {
  return invoke<RepositoryInfo>('open_repository', { path });
}

/** Clone a remote repository over HTTPS or SSH. */
export function cloneRepository(args: {
  url: string;
  destination: string;
  username?: string;
  password?: string;
}): Promise<RepositoryInfo> {
  return invoke<RepositoryInfo>('clone_repository', {
    url: args.url,
    destination: args.destination,
    username: args.username ?? null,
    password: args.password ?? null,
  });
}

/** Return information about the active repository, if any. */
export function currentRepository(): Promise<RepositoryInfo | null> {
  return invoke<RepositoryInfo | null>('current_repository');
}

/** Fetch the commit graph for the active repository. */
export function commitGraph(limit?: number): Promise<CommitGraph> {
  return invoke<CommitGraph>('commit_graph', { limit: limit ?? null });
}

/** List local and remote-tracking branches. */
export function listBranches(): Promise<BranchInfo[]> {
  return invoke<BranchInfo[]>('list_branches');
}

/** Create a new branch from a revspec or from `HEAD`. */
export function createBranch(name: string, target?: string): Promise<void> {
  return invoke('create_branch', { name, target: target ?? null });
}

/** Rename a local branch. */
export function renameBranch(oldName: string, newName: string): Promise<void> {
  return invoke('rename_branch', { oldName, newName });
}

/** Delete a local branch. */
export function deleteBranch(name: string): Promise<void> {
  return invoke('delete_branch', { name });
}

/** Check out a branch, updating the working tree and `HEAD`. */
export function checkoutBranch(name: string): Promise<void> {
  return invoke('checkout_branch', { name });
}

/** Fetch full details for a commit by id. */
export function commitDetails(id: string): Promise<CommitDetail> {
  return invoke<CommitDetail>('commit_details', { id });
}

/** Fetch the unified diff for a single file within a commit. */
export function fileDiff(commitId: string, path: string): Promise<FileDiff> {
  return invoke<FileDiff>('file_diff', { commitId, path });
}
