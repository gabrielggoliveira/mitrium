//! Tauri commands for opening and cloning repositories.

use std::path::PathBuf;

use tauri::State;

use crate::error::AppResult;
use crate::git::auth::Credentials;
use crate::git::repository;
use crate::models::RepositoryInfo;
use crate::state::AppState;

/// Open an existing local repository and make it the active repository.
#[tauri::command]
pub fn open_repository(path: String, state: State<'_, AppState>) -> AppResult<RepositoryInfo> {
    let repo = repository::open(PathBuf::from(&path).as_path())?;
    let info = repository::repository_info(&repo)?;
    state.set_active(PathBuf::from(&info.path))?;
    Ok(info)
}

/// Clone a remote repository and make the clone the active repository.
#[tauri::command]
pub fn clone_repository(
    url: String,
    destination: String,
    username: Option<String>,
    password: Option<String>,
    state: State<'_, AppState>,
) -> AppResult<RepositoryInfo> {
    let credentials = Credentials { username, password };
    let info = repository::clone(&url, PathBuf::from(&destination).as_path(), credentials)?;
    state.set_active(PathBuf::from(&info.path))?;
    Ok(info)
}

/// Return information about the currently active repository, if any.
#[tauri::command]
pub fn current_repository(state: State<'_, AppState>) -> AppResult<Option<RepositoryInfo>> {
    match state.active_path()? {
        None => Ok(None),
        Some(path) => {
            let repo = repository::open(&path)?;
            Ok(Some(repository::repository_info(&repo)?))
        }
    }
}
