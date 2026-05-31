//! Tauri command for inspecting commit details.

use tauri::State;

use crate::error::AppResult;
use crate::git::commit;
use crate::models::CommitDetail;
use crate::state::AppState;

/// Return full details for a commit in the active repository.
#[tauri::command]
pub fn commit_details(id: String, state: State<'_, AppState>) -> AppResult<CommitDetail> {
    let repo = state.open_active()?;
    commit::commit_details(&repo, &id)
}
