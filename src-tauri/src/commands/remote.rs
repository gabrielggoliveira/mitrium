//! Tauri commands for remote operations, emitting progress events.
//!
//! Progress is forwarded to the frontend on the `remote-progress` event as a
//! [`RemoteProgress`] payload. The frontend listens for these to render a
//! progress indicator during fetch, pull and push.

use tauri::{AppHandle, Emitter, State};

use crate::error::AppResult;
use crate::git::auth::Credentials;
use crate::git::remote;
use crate::models::{RemoteOutcome, RemoteProgress};
use crate::state::AppState;

/// Event name used for streaming remote operation progress.
pub const PROGRESS_EVENT: &str = "remote-progress";

/// List the configured remotes for the active repository.
#[tauri::command]
pub fn list_remotes(state: State<'_, AppState>) -> AppResult<Vec<String>> {
    let repo = state.open_active()?;
    remote::list_remotes(&repo)
}

/// Fetch updates from a remote, emitting progress events.
#[tauri::command]
pub fn fetch_remote(
    remote: String,
    username: Option<String>,
    password: Option<String>,
    app: AppHandle,
    state: State<'_, AppState>,
) -> AppResult<RemoteOutcome> {
    let repo = state.open_active()?;
    let credentials = Credentials { username, password };
    remote::fetch(&repo, &remote, credentials, progress_emitter(app))
}

/// Pull (fetch + fast-forward) the current branch from a remote.
#[tauri::command]
pub fn pull_remote(
    remote: String,
    username: Option<String>,
    password: Option<String>,
    app: AppHandle,
    state: State<'_, AppState>,
) -> AppResult<RemoteOutcome> {
    let repo = state.open_active()?;
    let credentials = Credentials { username, password };
    remote::pull(&repo, &remote, credentials, progress_emitter(app))
}

/// Push a local branch to a remote, emitting progress events.
#[tauri::command]
pub fn push_remote(
    remote: String,
    branch: String,
    username: Option<String>,
    password: Option<String>,
    app: AppHandle,
    state: State<'_, AppState>,
) -> AppResult<RemoteOutcome> {
    let repo = state.open_active()?;
    let credentials = Credentials { username, password };
    remote::push(&repo, &remote, &branch, credentials, progress_emitter(app))
}

/// Build a progress callback that emits each update on [`PROGRESS_EVENT`].
fn progress_emitter(app: AppHandle) -> impl FnMut(RemoteProgress) {
    move |progress| {
        let _ = app.emit(PROGRESS_EVENT, progress);
    }
}
