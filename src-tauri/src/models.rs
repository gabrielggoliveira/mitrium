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
