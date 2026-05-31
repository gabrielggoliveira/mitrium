//! Serializable data-transfer objects shared between the backend and the
//! React frontend.
//!
//! Every struct here uses `camelCase` field names to match TypeScript
//! conventions on the frontend side.

use serde::{Deserialize, Serialize};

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
