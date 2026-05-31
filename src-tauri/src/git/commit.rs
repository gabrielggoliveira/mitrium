//! Inspecting individual commits.

use git2::Repository;

use crate::error::AppResult;
use crate::git::diff::{diff_commit_to_parent, file_changes, find_commit};
use crate::models::CommitDetail;

/// Load full details for the commit identified by `id`, including the list of
/// files changed relative to its first parent.
///
/// # Errors
///
/// Returns an error if the commit cannot be found or its diff cannot be built.
pub fn commit_details(repo: &Repository, id: &str) -> AppResult<CommitDetail> {
    let commit = find_commit(repo, id)?;
    let diff = diff_commit_to_parent(repo, &commit)?;
    let (files, total_insertions, total_deletions) = file_changes(&diff)?;

    let author = commit.author();
    let committer = commit.committer();
    let message = commit.message().unwrap_or("");
    let summary = commit.summary().unwrap_or("").to_string();
    let body = message
        .strip_prefix(&summary)
        .map(|rest| rest.trim_start_matches(['\n', '\r']).to_string())
        .unwrap_or_default();

    Ok(CommitDetail {
        id: commit.id().to_string(),
        short_id: commit
            .as_object()
            .short_id()
            .ok()
            .and_then(|buf| buf.as_str().map(str::to_string))
            .unwrap_or_else(|| commit.id().to_string()[..7].to_string()),
        summary,
        body,
        author_name: author.name().unwrap_or("").to_string(),
        author_email: author.email().unwrap_or("").to_string(),
        author_timestamp_ms: author.when().seconds() * 1000,
        committer_name: committer.name().unwrap_or("").to_string(),
        committer_email: committer.email().unwrap_or("").to_string(),
        committer_timestamp_ms: committer.when().seconds() * 1000,
        parents: commit.parent_ids().map(|id| id.to_string()).collect(),
        files,
        total_insertions,
        total_deletions,
    })
}
