//! Tauri command for the file diff viewer.

use tauri::State;

use crate::error::AppResult;
use crate::git::diff::{self, find_commit};
use crate::models::FileDiff;
use crate::state::AppState;

/// Return the unified diff for a single file changed by a commit.
#[tauri::command]
pub fn file_diff(
    commit_id: String,
    path: String,
    state: State<'_, AppState>,
) -> AppResult<FileDiff> {
    let repo = state.open_active()?;
    let commit = find_commit(&repo, &commit_id)?;
    diff::file_diff(&repo, &commit, &path)
}
