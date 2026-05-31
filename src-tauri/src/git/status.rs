//! Working directory status, staging and committing.

use std::path::Path;

use git2::{IndexAddOption, Repository, ResetType, Status, StatusOptions};

use crate::error::{AppError, AppResult};
use crate::models::{FileStatus, StatusEntry, WorkingStatus};

/// Compute the working directory status, separating staged (index) changes from
/// unstaged (working tree) changes. A file may appear in both lists when it has
/// both staged and unstaged modifications.
///
/// # Errors
///
/// Returns an error if the status cannot be computed.
pub fn status(repo: &Repository) -> AppResult<WorkingStatus> {
    let mut options = StatusOptions::new();
    options
        .include_untracked(true)
        .recurse_untracked_dirs(true)
        .renames_head_to_index(true)
        .renames_index_to_workdir(true);

    let statuses = repo.statuses(Some(&mut options))?;
    let mut staged = Vec::new();
    let mut unstaged = Vec::new();

    for entry in statuses.iter() {
        let flags = entry.status();
        let path = entry.path().unwrap_or("").to_string();
        if path.is_empty() {
            continue;
        }

        if let Some(status) = staged_status(flags) {
            let old_path = entry
                .head_to_index()
                .and_then(|d| d.old_file().path())
                .map(|p| p.to_string_lossy().into_owned())
                .filter(|old| old != &path);
            staged.push(StatusEntry {
                path: path.clone(),
                old_path,
                status,
                is_untracked: false,
            });
        }

        if let Some(status) = unstaged_status(flags) {
            let is_untracked = flags.contains(Status::WT_NEW);
            let old_path = entry
                .index_to_workdir()
                .and_then(|d| d.old_file().path())
                .map(|p| p.to_string_lossy().into_owned())
                .filter(|old| old != &path);
            unstaged.push(StatusEntry {
                path,
                old_path,
                status,
                is_untracked,
            });
        }
    }

    staged.sort_by(|a, b| a.path.cmp(&b.path));
    unstaged.sort_by(|a, b| a.path.cmp(&b.path));

    Ok(WorkingStatus { staged, unstaged })
}

/// Determine the staged [`FileStatus`] from status flags, if any.
fn staged_status(flags: Status) -> Option<FileStatus> {
    if flags.contains(Status::INDEX_NEW) {
        Some(FileStatus::Added)
    } else if flags.contains(Status::INDEX_MODIFIED) {
        Some(FileStatus::Modified)
    } else if flags.contains(Status::INDEX_DELETED) {
        Some(FileStatus::Deleted)
    } else if flags.contains(Status::INDEX_RENAMED) {
        Some(FileStatus::Renamed)
    } else if flags.contains(Status::INDEX_TYPECHANGE) {
        Some(FileStatus::Typechange)
    } else {
        None
    }
}

/// Determine the unstaged [`FileStatus`] from status flags, if any.
fn unstaged_status(flags: Status) -> Option<FileStatus> {
    if flags.contains(Status::WT_NEW) {
        Some(FileStatus::Added)
    } else if flags.contains(Status::WT_MODIFIED) {
        Some(FileStatus::Modified)
    } else if flags.contains(Status::WT_DELETED) {
        Some(FileStatus::Deleted)
    } else if flags.contains(Status::WT_RENAMED) {
        Some(FileStatus::Renamed)
    } else if flags.contains(Status::WT_TYPECHANGE) {
        Some(FileStatus::Typechange)
    } else {
        None
    }
}

/// Stage a single path. Deleted files are removed from the index; existing
/// files are added.
///
/// # Errors
///
/// Returns an error if the index cannot be updated.
pub fn stage_path(repo: &Repository, path: &str) -> AppResult<()> {
    let mut index = repo.index()?;
    let workdir = repo
        .workdir()
        .ok_or_else(|| AppError::InvalidPath("repository has no working directory".into()))?;

    if workdir.join(path).exists() {
        index.add_path(Path::new(path))?;
    } else {
        index.remove_path(Path::new(path))?;
    }
    index.write()?;
    Ok(())
}

/// Stage every change in the working tree, including deletions.
///
/// # Errors
///
/// Returns an error if the index cannot be updated.
pub fn stage_all(repo: &Repository) -> AppResult<()> {
    let mut index = repo.index()?;
    index.add_all(["*"].iter(), IndexAddOption::DEFAULT, None)?;
    index.update_all(["*"].iter(), None)?;
    index.write()?;
    Ok(())
}

/// Unstage a single path, resetting its index entry to match `HEAD`.
///
/// # Errors
///
/// Returns an error if the reset fails.
pub fn unstage_path(repo: &Repository, path: &str) -> AppResult<()> {
    match repo.head() {
        Ok(head) => {
            let commit = head.peel_to_commit()?;
            repo.reset_default(Some(commit.as_object()), [path].iter())?;
        }
        Err(_) => {
            // No commits yet: simply drop the entry from the index.
            let mut index = repo.index()?;
            index.remove_path(Path::new(path))?;
            index.write()?;
        }
    }
    Ok(())
}

/// Unstage all changes, resetting the index to match `HEAD`.
///
/// # Errors
///
/// Returns an error if the reset fails.
pub fn unstage_all(repo: &Repository) -> AppResult<()> {
    match repo.head() {
        Ok(head) => {
            let commit = head.peel_to_commit()?;
            repo.reset(commit.as_object(), ResetType::Mixed, None)?;
        }
        Err(_) => {
            let mut index = repo.index()?;
            index.clear()?;
            index.write()?;
        }
    }
    Ok(())
}

/// Create a commit from the current index with `message`.
///
/// Uses the signature configured for the repository (`user.name` /
/// `user.email`). Returns the new commit hash.
///
/// # Errors
///
/// Returns [`AppError::InvalidInput`] for an empty message and
/// [`AppError::Conflict`] when there is nothing staged to commit.
pub fn commit(repo: &Repository, message: &str) -> AppResult<String> {
    if message.trim().is_empty() {
        return Err(AppError::InvalidInput("commit message is empty".into()));
    }

    let signature = repo.signature().map_err(|_| {
        AppError::InvalidInput(
            "no committer identity configured (set user.name and user.email)".into(),
        )
    })?;

    let mut index = repo.index()?;
    let tree_id = index.write_tree()?;
    let tree = repo.find_tree(tree_id)?;

    let parents: Vec<git2::Commit> = match repo.head() {
        Ok(head) => vec![head.peel_to_commit()?],
        Err(_) => Vec::new(),
    };

    // Reject empty commits that do not change the tree.
    if let Some(parent) = parents.first() {
        if parent.tree_id() == tree_id {
            return Err(AppError::Conflict("no staged changes to commit".into()));
        }
    }

    let parent_refs: Vec<&git2::Commit> = parents.iter().collect();
    let oid = repo.commit(
        Some("HEAD"),
        &signature,
        &signature,
        message,
        &tree,
        &parent_refs,
    )?;

    Ok(oid.to_string())
}
