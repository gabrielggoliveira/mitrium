//! Shared diff helpers used by commit details and the file diff viewer.

use git2::{Commit, Delta, Diff, DiffOptions, Oid, Repository};

use crate::error::{AppError, AppResult};
use crate::models::{DiffHunk, DiffLine, DiffLineKind, FileChange, FileDiff, FileStatus};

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

/// Build the unified diff for a single `path` changed by `commit`.
///
/// The file is matched against the new path (for additions, modifications and
/// renames) or the old path (for deletions).
///
/// # Errors
///
/// Returns [`AppError::NotFound`] when the path was not changed by the commit.
pub fn file_diff(repo: &Repository, commit: &Commit<'_>, path: &str) -> AppResult<FileDiff> {
    let diff = diff_commit_to_parent(repo, commit)?;
    file_diff_from(&diff, path)
}

/// Build the unified diff for `path` between `HEAD` and the index (staged) or
/// between the index and the working tree (unstaged).
///
/// # Errors
///
/// Returns [`AppError::NotFound`] when the path has no matching change.
pub fn working_file_diff(repo: &Repository, path: &str, staged: bool) -> AppResult<FileDiff> {
    let mut options = DiffOptions::new();
    options.context_lines(3).include_untracked(true);

    let diff = if staged {
        let head_tree = match repo.head() {
            Ok(head) => Some(head.peel_to_tree()?),
            Err(_) => None,
        };
        repo.diff_tree_to_index(head_tree.as_ref(), None, Some(&mut options))?
    } else {
        options.recurse_untracked_dirs(true);
        repo.diff_index_to_workdir(None, Some(&mut options))?
    };

    file_diff_from(&diff, path)
}

/// Find the delta for `path` within `diff` and build its [`FileDiff`].
fn file_diff_from(diff: &Diff<'_>, path: &str) -> AppResult<FileDiff> {
    let count = diff.deltas().len();
    for index in 0..count {
        let delta = diff
            .get_delta(index)
            .ok_or_else(|| AppError::Git("missing diff delta".into()))?;

        let new_path = delta
            .new_file()
            .path()
            .map(|p| p.to_string_lossy().into_owned());
        let old_path = delta
            .old_file()
            .path()
            .map(|p| p.to_string_lossy().into_owned());

        if new_path.as_deref() != Some(path) && old_path.as_deref() != Some(path) {
            continue;
        }

        let resolved_path = new_path
            .clone()
            .or_else(|| old_path.clone())
            .unwrap_or_default();
        let is_binary = delta.flags().is_binary();
        let hunks = if is_binary {
            Vec::new()
        } else {
            collect_hunks(diff, index)?
        };

        return Ok(FileDiff {
            old_path: old_path.filter(|old| Some(old.as_str()) != new_path.as_deref()),
            path: resolved_path,
            status: map_status(delta.status()),
            is_binary,
            hunks,
        });
    }

    Err(AppError::NotFound(format!(
        "file '{path}' has no matching change in this diff"
    )))
}

/// Convert a libgit2 diff line origin character to a [`DiffLineKind`].
fn line_kind(origin: char) -> DiffLineKind {
    match origin {
        '+' | '>' => DiffLineKind::Addition,
        '-' | '<' => DiffLineKind::Deletion,
        _ => DiffLineKind::Context,
    }
}

/// Extract the hunks and lines for the delta at `index`.
fn collect_hunks(diff: &Diff<'_>, index: usize) -> AppResult<Vec<DiffHunk>> {
    let patch = match git2::Patch::from_diff(diff, index)? {
        Some(patch) => patch,
        None => return Ok(Vec::new()),
    };

    let mut hunks = Vec::new();
    for hunk_index in 0..patch.num_hunks() {
        let (hunk, line_count) = patch.hunk(hunk_index)?;
        let header = String::from_utf8_lossy(hunk.header())
            .trim_end()
            .to_string();

        let mut lines = Vec::new();
        for line_index in 0..line_count {
            let line = patch.line_in_hunk(hunk_index, line_index)?;
            lines.push(DiffLine {
                kind: line_kind(line.origin()),
                content: String::from_utf8_lossy(line.content())
                    .trim_end_matches('\n')
                    .to_string(),
                old_lineno: line.old_lineno(),
                new_lineno: line.new_lineno(),
            });
        }

        hunks.push(DiffHunk { header, lines });
    }

    Ok(hunks)
}
