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

/** A repository the user has opened before, persisted across sessions. */
export interface RecentRepository {
  path: string;
  name: string;
  /** Epoch milliseconds of the last time the repository was opened. */
  lastOpened: number;
}
