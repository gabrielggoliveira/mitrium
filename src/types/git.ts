/**
 * TypeScript mirrors of the serializable models returned by the Rust backend.
 * Field names match the backend `camelCase` serde renaming.
 */

/** Machine-readable category for an {@link AppError}. */
export type ErrorKind =
  | 'notFound'
  | 'invalidPath'
  | 'authentication'
  | 'network'
  | 'conflict'
  | 'invalidInput'
  | 'git'
  | 'io'
  | 'internal';

/** Error payload serialized by the backend `AppError` type. */
export interface AppError {
  kind: ErrorKind;
  message: string;
}

/** High-level information about an opened repository. */
export interface RepositoryInfo {
  path: string;
  name: string;
  currentBranch: string | null;
  isEmpty: boolean;
  isBare: boolean;
  headDetached: boolean;
}

/** The category of a reference decorating a commit. */
export type RefKind = 'localBranch' | 'remoteBranch' | 'tag' | 'head';

/** A reference label attached to a commit node. */
export interface RefLabel {
  name: string;
  kind: RefKind;
  isHead: boolean;
}

/** A single commit node in the commit graph. */
export interface GraphCommit {
  id: string;
  shortId: string;
  summary: string;
  authorName: string;
  authorEmail: string;
  timestampMs: number;
  parents: string[];
  refs: RefLabel[];
}

/** The full commit graph for a repository. */
export interface CommitGraph {
  commits: GraphCommit[];
  head: string | null;
}

/** Information about a single branch (local or remote-tracking). */
export interface BranchInfo {
  name: string;
  fullName: string;
  isHead: boolean;
  isRemote: boolean;
  upstream: string | null;
  ahead: number;
  behind: number;
  targetId: string | null;
}

/** A repository the user has opened before, persisted across sessions. */
export interface RecentRepository {
  path: string;
  name: string;
  /** Epoch milliseconds of the last time the repository was opened. */
  lastOpened: number;
}
