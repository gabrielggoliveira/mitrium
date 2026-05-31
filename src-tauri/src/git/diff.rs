//! Shared diff helpers used by commit details and the file diff viewer.

use git2::{Commit, Delta, Diff, DiffOptions, Oid, Repository};

use crate::error::{AppError, AppResult};
use crate::models::{FileChange, FileStatus};

/// Map a libgit2 [`Delta`] status to the serializable [`FileStatus`].
pub fn map_status(delta: Delta) -> FileStatus {
    match delta {
        Delta::Added => FileStatus::Added,
        Delta::Deleted => FileStatus::Deleted,
        Delta::Modified => FileStatus::Modified,
        Delta::Renamed => FileStatus::Renamed,
        Delta::Copied => FileStatus::Copied,
        Delta::Typechange => FileStatus::Typechange,
        _ => FileStatus::Other,
    }
}

/// Parse a commit id string and load the corresponding commit.
///
/// # Errors
///
/// Returns [`AppError::InvalidInput`] for malformed ids and
/// [`AppError::NotFound`] when the commit does not exist.
pub fn find_commit<'repo>(repo: &'repo Repository, id: &str) -> AppResult<Commit<'repo>> {
    let oid = Oid::from_str(id)
        .map_err(|_| AppError::InvalidInput(format!("invalid commit id: {id}")))?;
    repo.find_commit(oid)
        .map_err(|_| AppError::NotFound(format!("commit not found: {id}")))
}

/// Build the diff between a commit and its first parent (or the empty tree for
/// a root commit), with rename detection enabled.
///
/// # Errors
///
/// Returns an error if the trees cannot be resolved or diffed.
pub fn diff_commit_to_parent<'repo>(
    repo: &'repo Repository,
    commit: &Commit<'repo>,
) -> AppResult<Diff<'repo>> {
    let tree = commit.tree()?;
    let parent_tree = if commit.parent_count() > 0 {
        Some(commit.parent(0)?.tree()?)
    } else {
        None
    };

    let mut options = DiffOptions::new();
    options.context_lines(3);
    let mut diff = repo.diff_tree_to_tree(parent_tree.as_ref(), Some(&tree), Some(&mut options))?;
    diff.find_similar(None)?;
    Ok(diff)
}

/// Summarize each file changed in `diff` with its line statistics.
///
/// Returns the per-file changes together with the total insertions and
/// deletions across the diff.
///
/// # Errors
///
/// Returns an error if patch generation fails.
pub fn file_changes(diff: &Diff<'_>) -> AppResult<(Vec<FileChange>, usize, usize)> {
    let mut files = Vec::new();
    let mut total_insertions = 0;
    let mut total_deletions = 0;

    let count = diff.deltas().len();
    for index in 0..count {
        let delta = diff
            .get_delta(index)
            .ok_or_else(|| AppError::Git("missing diff delta".into()))?;

        let path = delta
            .new_file()
            .path()
            .or_else(|| delta.old_file().path())
            .map(|p| p.to_string_lossy().into_owned())
            .unwrap_or_default();

        let old_path = delta
            .old_file()
            .path()
            .map(|p| p.to_string_lossy().into_owned())
            .filter(|old| old != &path);

        let is_binary = delta.flags().is_binary();
        let (insertions, deletions) = if is_binary {
            (0, 0)
        } else {
            match git2::Patch::from_diff(diff, index)? {
                Some(patch) => {
                    let (_, additions, deletions) = patch.line_stats()?;
                    (additions, deletions)
                }
                None => (0, 0),
            }
        };

        total_insertions += insertions;
        total_deletions += deletions;

        files.push(FileChange {
            path,
            old_path,
            status: map_status(delta.status()),
            insertions,
            deletions,
            is_binary,
        });
    }

    Ok((files, total_insertions, total_deletions))
}
