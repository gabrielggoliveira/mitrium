//! Opening and cloning Git repositories.

use std::path::Path;

use git2::build::RepoBuilder;
use git2::{FetchOptions, RemoteCallbacks, Repository};

use crate::error::{AppError, AppResult};
use crate::git::auth::{credentials_callback, Credentials};
use crate::models::RepositoryInfo;

/// Open an existing repository, discovering the git directory upwards from
/// `path` so that a subdirectory of a working tree also resolves correctly.
///
/// # Errors
///
/// Returns [`AppError::InvalidPath`] if `path` is not inside a Git repository.
pub fn open(path: &Path) -> AppResult<Repository> {
    if !path.exists() {
        return Err(AppError::InvalidPath(format!(
            "path does not exist: {}",
            path.display()
        )));
    }

    Repository::discover(path).map_err(|_| {
        AppError::InvalidPath(format!(
            "no Git repository found at or above: {}",
            path.display()
        ))
    })
}

/// Collect high-level [`RepositoryInfo`] for an open repository.
///
/// # Errors
///
/// Returns an error if the repository state cannot be inspected.
pub fn repository_info(repo: &Repository) -> AppResult<RepositoryInfo> {
    let is_empty = repo.is_empty()?;
    let is_bare = repo.is_bare();

    let path = if is_bare {
        repo.path().to_path_buf()
    } else {
        repo.workdir()
            .map(Path::to_path_buf)
            .unwrap_or_else(|| repo.path().to_path_buf())
    };

    let name = path
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("repository")
        .to_string();

    let (current_branch, head_detached) = if is_empty {
        (None, false)
    } else {
        let detached = repo.head_detached().unwrap_or(false);
        let head = repo.head().ok();
        let branch = head
            .as_ref()
            .filter(|_| !detached)
            .and_then(|h| h.shorthand())
            .map(str::to_string);
        (branch, detached)
    };

    Ok(RepositoryInfo {
        path: path.to_string_lossy().into_owned(),
        name,
        current_branch,
        is_empty,
        is_bare,
        head_detached,
    })
}

/// Clone a remote repository over HTTPS or SSH into `destination`.
///
/// # Errors
///
/// Returns [`AppError::Authentication`] or [`AppError::Network`] on transport
/// failures, and [`AppError::Git`] for other clone errors.
pub fn clone(url: &str, destination: &Path, credentials: Credentials) -> AppResult<RepositoryInfo> {
    if url.trim().is_empty() {
        return Err(AppError::InvalidInput("clone URL is empty".into()));
    }

    let mut callbacks = RemoteCallbacks::new();
    callbacks.credentials(credentials_callback(credentials));

    let mut fetch_options = FetchOptions::new();
    fetch_options.remote_callbacks(callbacks);

    let mut builder = RepoBuilder::new();
    builder.fetch_options(fetch_options);

    let repo = builder.clone(url, destination)?;
    repository_info(&repo)
}
