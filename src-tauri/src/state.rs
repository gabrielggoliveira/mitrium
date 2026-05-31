//! Shared application state managed by Tauri.
//!
//! `git2::Repository` is not `Sync`, so rather than holding an open handle we
//! store the path of the active repository behind a [`Mutex`] and re-open it
//! per command. Opening a repository is cheap and avoids cross-thread issues.

use std::path::{Path, PathBuf};
use std::sync::Mutex;

use git2::Repository;

use crate::error::{AppError, AppResult};
use crate::git::repository;

/// Global state holding the currently active repository path.
#[derive(Default)]
pub struct AppState {
    active_path: Mutex<Option<PathBuf>>,
}

impl AppState {
    /// Create empty state with no active repository.
    #[must_use]
    pub fn new() -> Self {
        Self::default()
    }

    /// Record `path` as the active repository.
    pub fn set_active(&self, path: PathBuf) -> AppResult<()> {
        let mut guard = self
            .active_path
            .lock()
            .map_err(|_| AppError::Internal("state lock poisoned".into()))?;
        *guard = Some(path);
        Ok(())
    }

    /// Return the active repository path, if one is set.
    pub fn active_path(&self) -> AppResult<Option<PathBuf>> {
        let guard = self
            .active_path
            .lock()
            .map_err(|_| AppError::Internal("state lock poisoned".into()))?;
        Ok(guard.clone())
    }

    /// Open the active repository, returning an error if none is set.
    ///
    /// # Errors
    ///
    /// Returns [`AppError::InvalidInput`] when no repository is active.
    pub fn open_active(&self) -> AppResult<Repository> {
        let path = self
            .active_path()?
            .ok_or_else(|| AppError::InvalidInput("no repository is currently open".into()))?;
        repository::open(&path)
    }
}

/// Open a repository at an explicit path (used when a command receives a path
/// argument directly rather than relying on the active repository).
///
/// # Errors
///
/// Propagates [`crate::git::repository::open`] errors.
pub fn open_at(path: &Path) -> AppResult<Repository> {
    repository::open(path)
}
