//! Tauri commands for branch management.

use tauri::State;

use crate::error::AppResult;
use crate::git::branch;
use crate::models::BranchInfo;
use crate::state::AppState;

/// List local and remote-tracking branches for the active repository.
#[tauri::command]
pub fn list_branches(state: State<'_, AppState>) -> AppResult<Vec<BranchInfo>> {
    let repo = state.open_active()?;
    branch::list_branches(&repo)
}

/// Create a new branch from `target` (a revspec) or from `HEAD`.
#[tauri::command]
pub fn create_branch(
    name: String,
    target: Option<String>,
    state: State<'_, AppState>,
) -> AppResult<()> {
    let repo = state.open_active()?;
    branch::create_branch(&repo, &name, target.as_deref())
}

/// Rename a local branch.
#[tauri::command]
pub fn rename_branch(
    old_name: String,
    new_name: String,
    state: State<'_, AppState>,
) -> AppResult<()> {
    let repo = state.open_active()?;
    branch::rename_branch(&repo, &old_name, &new_name)
}

/// Delete a local branch.
#[tauri::command]
pub fn delete_branch(name: String, state: State<'_, AppState>) -> AppResult<()> {
    let repo = state.open_active()?;
    branch::delete_branch(&repo, &name)
}

/// Check out a branch, updating the working tree and `HEAD`.
#[tauri::command]
pub fn checkout_branch(name: String, state: State<'_, AppState>) -> AppResult<()> {
    let repo = state.open_active()?;
    branch::checkout_branch(&repo, &name)
}
