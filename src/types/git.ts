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

/** Progress update emitted during a network remote operation. */
export interface RemoteProgress {
  operation: string;
  phase: string;
  received: number;
  total: number;
  bytes: number;
}

/** Outcome of a fetch, pull or push operation. */
export interface RemoteOutcome {
  remote: string;
  message: string;
  changed: boolean;
}

/** A single entry in the working directory status. */
export interface StatusEntry {
  path: string;
  oldPath: string | null;
  status: FileStatus;
  isUntracked: boolean;
}

/** The working directory status, split into staged and unstaged changes. */
export interface WorkingStatus {
  staged: StatusEntry[];
  unstaged: StatusEntry[];
}

/** The role of a single line within a unified diff. */
export type DiffLineKind = 'context' | 'addition' | 'deletion';

/** A single line of a unified diff. */
export interface DiffLine {
  kind: DiffLineKind;
  content: string;
  oldLineno: number | null;
  newLineno: number | null;
}

/** A contiguous hunk of changes within a file diff. */
export interface DiffHunk {
  header: string;
  lines: DiffLine[];
}

/** The full unified diff for a single file within a commit. */
export interface FileDiff {
  path: string;
  oldPath: string | null;
  status: FileStatus;
  isBinary: boolean;
  hunks: DiffHunk[];
}

/** The nature of a change to a file within a diff. */
export type FileStatus =
  | 'added'
  | 'modified'
  | 'deleted'
  | 'renamed'
  | 'copied'
  | 'typechange'
  | 'other';

/** A single changed file with its line statistics. */
export interface FileChange {
  path: string;
  oldPath: string | null;
  status: FileStatus;
  insertions: number;
  deletions: number;
  isBinary: boolean;
}

/** Full details of a single commit. */
export interface CommitDetail {
  id: string;
  shortId: string;
  summary: string;
  body: string;
  authorName: string;
  authorEmail: string;
  authorTimestampMs: number;
  committerName: string;
  committerEmail: string;
  committerTimestampMs: number;
  parents: string[];
  files: FileChange[];
  totalInsertions: number;
  totalDeletions: number;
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
