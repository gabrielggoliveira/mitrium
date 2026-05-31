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
  RemoteOutcome,
  RepositoryInfo,
  WorkingStatus,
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

/** Fetch the working directory status (staged and unstaged changes). */
export function workingStatus(): Promise<WorkingStatus> {
  return invoke<WorkingStatus>('working_status');
}

/** Stage a single file path. */
export function stageFile(path: string): Promise<void> {
  return invoke('stage_file', { path });
}

/** Stage all changes in the working tree. */
export function stageAll(): Promise<void> {
  return invoke('stage_all');
}

/** Unstage a single file path. */
export function unstageFile(path: string): Promise<void> {
  return invoke('unstage_file', { path });
}

/** Unstage all staged changes. */
export function unstageAll(): Promise<void> {
  return invoke('unstage_all');
}

/** Create a commit from the staged changes, returning the new commit id. */
export function commitChanges(message: string): Promise<string> {
  return invoke<string>('commit_changes', { message });
}

/** Fetch the unified diff for a working-tree file (staged or unstaged). */
export function workingFileDiff(
  path: string,
  staged: boolean,
): Promise<FileDiff> {
  return invoke<FileDiff>('working_file_diff', { path, staged });
}

/** Credentials accepted by the remote operations. */
export interface RemoteCredentials {
  username?: string;
  password?: string;
}

/** List the configured remotes for the active repository. */
export function listRemotes(): Promise<string[]> {
  return invoke<string[]>('list_remotes');
}

/** Fetch updates from a remote. */
export function fetchRemote(
  remote: string,
  credentials: RemoteCredentials = {},
): Promise<RemoteOutcome> {
  return invoke<RemoteOutcome>('fetch_remote', {
    remote,
    username: credentials.username ?? null,
    password: credentials.password ?? null,
  });
}

/** Pull (fetch + fast-forward) the current branch from a remote. */
export function pullRemote(
  remote: string,
  credentials: RemoteCredentials = {},
): Promise<RemoteOutcome> {
  return invoke<RemoteOutcome>('pull_remote', {
    remote,
    username: credentials.username ?? null,
    password: credentials.password ?? null,
  });
}

/** Push a local branch to a remote. */
export function pushRemote(
  remote: string,
  branch: string,
  credentials: RemoteCredentials = {},
): Promise<RemoteOutcome> {
  return invoke<RemoteOutcome>('push_remote', {
    remote,
    branch,
    username: credentials.username ?? null,
    password: credentials.password ?? null,
  });
}
