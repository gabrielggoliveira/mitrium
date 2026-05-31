//! Serializable data-transfer objects shared between the backend and the
//! React frontend.
//!
//! Every struct here uses `camelCase` field names to match TypeScript
//! conventions on the frontend side.

use serde::{Deserialize, Serialize};

/// The kind of reference decorating a commit in the graph.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum RefKind {
    /// A local branch (`refs/heads/*`).
    LocalBranch,
    /// A remote-tracking branch (`refs/remotes/*`).
    RemoteBranch,
    /// A tag (`refs/tags/*`).
    Tag,
    /// The symbolic `HEAD` reference.
    Head,
}

/// A reference label attached to a commit node.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RefLabel {
    /// Human-readable short name (e.g. `main`, `origin/main`, `v1.0`).
    pub name: String,
    /// The category of the reference.
    pub kind: RefKind,
    /// Whether this reference is the currently checked-out `HEAD`.
    pub is_head: bool,
}

/// A single commit node for the commit graph.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GraphCommit {
    /// Full 40-character commit hash.
    pub id: String,
    /// Abbreviated commit hash.
    pub short_id: String,
    /// First line of the commit message.
    pub summary: String,
    /// Author display name.
    pub author_name: String,
    /// Author email address.
    pub author_email: String,
    /// Author time in epoch milliseconds.
    pub timestamp_ms: i64,
    /// Parent commit hashes, in order.
    pub parents: Vec<String>,
    /// References pointing at this commit.
    pub refs: Vec<RefLabel>,
}

/// The full commit graph for a repository.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CommitGraph {
    /// Commits ordered topologically, newest first.
    pub commits: Vec<GraphCommit>,
    /// Hash of the commit `HEAD` currently points to, if any.
    pub head: Option<String>,
}

/// Information about a single branch (local or remote-tracking).
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BranchInfo {
    /// Short branch name (e.g. `main` or `origin/main`).
    pub name: String,
    /// Fully-qualified reference name (e.g. `refs/heads/main`).
    pub full_name: String,
    /// Whether this branch is the currently checked-out `HEAD`.
    pub is_head: bool,
    /// Whether this is a remote-tracking branch.
    pub is_remote: bool,
    /// Upstream branch name, if the branch tracks one.
    pub upstream: Option<String>,
    /// Number of commits ahead of the upstream branch.
    pub ahead: usize,
    /// Number of commits behind the upstream branch.
    pub behind: usize,
    /// Hash of the commit the branch points to.
    pub target_id: Option<String>,
}

/// The nature of a change to a file within a diff.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum FileStatus {
    /// The file was newly added.
    Added,
    /// The file content was modified.
    Modified,
    /// The file was deleted.
    Deleted,
    /// The file was renamed.
    Renamed,
    /// The file was copied.
    Copied,
    /// The file's type changed (e.g. file to symlink).
    Typechange,
    /// Any other or unknown change.
    Other,
}

/// A single changed file with its line statistics.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FileChange {
    /// Current path of the file.
    pub path: String,
    /// Previous path, for renames and copies.
    pub old_path: Option<String>,
    /// The kind of change.
    pub status: FileStatus,
    /// Number of inserted lines.
    pub insertions: usize,
    /// Number of deleted lines.
    pub deletions: usize,
    /// Whether the file is binary (no textual diff).
    pub is_binary: bool,
}

/// Full details of a single commit.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CommitDetail {
    /// Full commit hash.
    pub id: String,
    /// Abbreviated commit hash.
    pub short_id: String,
    /// First line of the commit message.
    pub summary: String,
    /// Remaining commit message body (may be empty).
    pub body: String,
    /// Author display name.
    pub author_name: String,
    /// Author email address.
    pub author_email: String,
    /// Author time in epoch milliseconds.
    pub author_timestamp_ms: i64,
    /// Committer display name.
    pub committer_name: String,
    /// Committer email address.
    pub committer_email: String,
    /// Committer time in epoch milliseconds.
    pub committer_timestamp_ms: i64,
    /// Parent commit hashes, in order.
    pub parents: Vec<String>,
    /// Files changed by this commit relative to its first parent.
    pub files: Vec<FileChange>,
    /// Total inserted lines across all files.
    pub total_insertions: usize,
    /// Total deleted lines across all files.
    pub total_deletions: usize,
}

/// The role of a single line within a unified diff.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum DiffLineKind {
    /// Unchanged context line present on both sides.
    Context,
    /// A line added on the new side.
    Addition,
    /// A line removed from the old side.
    Deletion,
}

/// A single line of a unified diff.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DiffLine {
    /// Whether the line is context, an addition or a deletion.
    pub kind: DiffLineKind,
    /// Line content without the leading origin marker. May include a newline.
    pub content: String,
    /// Line number on the old side, if applicable.
    pub old_lineno: Option<u32>,
    /// Line number on the new side, if applicable.
    pub new_lineno: Option<u32>,
}

/// A contiguous hunk of changes within a file diff.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DiffHunk {
    /// The hunk header (e.g. `@@ -1,3 +1,4 @@`).
    pub header: String,
    /// The lines contained in this hunk.
    pub lines: Vec<DiffLine>,
}

/// The full unified diff for a single file within a commit.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FileDiff {
    /// Current path of the file.
    pub path: String,
    /// Previous path, for renames and copies.
    pub old_path: Option<String>,
    /// The kind of change.
    pub status: FileStatus,
    /// Whether the file is binary (no textual diff available).
    pub is_binary: bool,
    /// The diff hunks, in order.
    pub hunks: Vec<DiffHunk>,
}

/// A single entry in the working directory status.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StatusEntry {
    /// Path of the file relative to the working directory root.
    pub path: String,
    /// Previous path for renamed entries.
    pub old_path: Option<String>,
    /// The kind of change.
    pub status: FileStatus,
    /// Whether the file is untracked (not yet known to Git).
    pub is_untracked: bool,
}

/// The full working directory status, split into staged and unstaged changes.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkingStatus {
    /// Changes staged in the index, ready to commit.
    pub staged: Vec<StatusEntry>,
    /// Changes in the working tree not yet staged.
    pub unstaged: Vec<StatusEntry>,
}

/// Progress update emitted during a network remote operation.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RemoteProgress {
    /// The operation in progress (`fetch`, `pull` or `push`).
    pub operation: String,
    /// A human-readable phase label.
    pub phase: String,
    /// Objects received/processed so far.
    pub received: usize,
    /// Total objects expected, when known.
    pub total: usize,
    /// Bytes transferred so far.
    pub bytes: usize,
}

/// Outcome of a fetch, pull or push operation.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RemoteOutcome {
    /// The remote that was operated on.
    pub remote: String,
    /// A human-readable summary of what happened.
    pub message: String,
    /// Whether the operation changed the local repository state.
    pub changed: bool,
}

/// High-level information about an opened repository.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RepositoryInfo {
    /// Absolute path to the repository working directory (or git dir if bare).
    pub path: String,
    /// Display name derived from the directory name.
    pub name: String,
    /// Name of the currently checked-out branch, if any.
    pub current_branch: Option<String>,
    /// Whether the repository has no commits yet.
    pub is_empty: bool,
    /// Whether the repository is bare (has no working directory).
    pub is_bare: bool,
    /// Whether `HEAD` is detached from any branch.
    pub head_detached: bool,
}
