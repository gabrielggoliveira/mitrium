//! Tauri command for fetching the commit graph.

use tauri::State;

use crate::error::AppResult;
use crate::git::graph;
use crate::models::CommitGraph;
use crate::state::AppState;

/// Return the commit graph for the active repository.
#[tauri::command]
pub fn commit_graph(limit: Option<usize>, state: State<'_, AppState>) -> AppResult<CommitGraph> {
    let repo = state.open_active()?;
    graph::commit_graph(&repo, limit)
}
