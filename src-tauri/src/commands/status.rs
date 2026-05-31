//! Tauri commands for the staging area and commit workflow.

use tauri::State;

use crate::error::AppResult;
use crate::git::diff;
use crate::git::status;
use crate::models::{FileDiff, WorkingStatus};
use crate::state::AppState;

/// Return the working directory status (staged and unstaged changes).
#[tauri::command]
pub fn working_status(state: State<'_, AppState>) -> AppResult<WorkingStatus> {
    let repo = state.open_active()?;
    status::status(&repo)
}

/// Stage a single file path.
#[tauri::command]
pub fn stage_file(path: String, state: State<'_, AppState>) -> AppResult<()> {
    let repo = state.open_active()?;
    status::stage_path(&repo, &path)
}

/// Stage all changes in the working tree.
#[tauri::command]
pub fn stage_all(state: State<'_, AppState>) -> AppResult<()> {
    let repo = state.open_active()?;
    status::stage_all(&repo)
}

/// Unstage a single file path.
#[tauri::command]
pub fn unstage_file(path: String, state: State<'_, AppState>) -> AppResult<()> {
    let repo = state.open_active()?;
    status::unstage_path(&repo, &path)
}

/// Unstage all staged changes.
#[tauri::command]
pub fn unstage_all(state: State<'_, AppState>) -> AppResult<()> {
    let repo = state.open_active()?;
    status::unstage_all(&repo)
}

/// Create a commit from the staged changes with the given message.
#[tauri::command]
pub fn commit_changes(message: String, state: State<'_, AppState>) -> AppResult<String> {
    let repo = state.open_active()?;
    status::commit(&repo, &message)
}

/// Return the unified diff for a working-tree file (staged or unstaged).
#[tauri::command]
pub fn working_file_diff(
    path: String,
    staged: bool,
    state: State<'_, AppState>,
) -> AppResult<FileDiff> {
    let repo = state.open_active()?;
    diff::working_file_diff(&repo, &path, staged)
}
