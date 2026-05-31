//! Tauri commands for remote operations, emitting progress events.
//!
//! Progress is forwarded to the frontend on the `remote-progress` event as a
//! [`RemoteProgress`] payload. The frontend listens for these to render a
//! progress indicator during fetch, pull and push.
//!
//! Network operations are blocking, so the fetch/pull/push commands are
//! `async` and run the `git2` work on a blocking thread via
//! [`tauri::async_runtime::spawn_blocking`]. This keeps the main (UI) thread
//! responsive instead of freezing the window during a transfer.

use std::path::PathBuf;

use tauri::{AppHandle, Emitter, State};

use crate::error::{AppError, AppResult};
use crate::git::auth::Credentials;
use crate::git::{remote, repository};
use crate::models::{RemoteOutcome, RemoteProgress};
use crate::state::AppState;

/// Event name used for streaming remote operation progress.
pub const PROGRESS_EVENT: &str = "remote-progress";

/// List the configured remotes for the active repository.
///
/// This is a fast, local operation, so it runs synchronously.
#[tauri::command]
pub fn list_remotes(state: State<'_, AppState>) -> AppResult<Vec<String>> {
    let repo = state.open_active()?;
    remote::list_remotes(&repo)
}

/// Resolve the active repository path, erroring when none is open.
fn active_path(state: &State<'_, AppState>) -> AppResult<PathBuf> {
    state
        .active_path()?
        .ok_or_else(|| AppError::InvalidInput("no repository is currently open".into()))
}

/// Fetch updates from a remote, emitting progress events.
#[tauri::command]
pub async fn fetch_remote(
    remote: String,
    username: Option<String>,
    password: Option<String>,
    app: AppHandle,
    state: State<'_, AppState>,
) -> AppResult<RemoteOutcome> {
    let path = active_path(&state)?;
    let credentials = Credentials { username, password };
    run_blocking(move || {
        let repo = repository::open(&path)?;
        remote::fetch(&repo, &remote, credentials, progress_emitter(app))
    })
    .await
}

/// Pull (fetch + fast-forward) the current branch from a remote.
#[tauri::command]
pub async fn pull_remote(
    remote: String,
    username: Option<String>,
    password: Option<String>,
    app: AppHandle,
    state: State<'_, AppState>,
) -> AppResult<RemoteOutcome> {
    let path = active_path(&state)?;
    let credentials = Credentials { username, password };
    run_blocking(move || {
        let repo = repository::open(&path)?;
        remote::pull(&repo, &remote, credentials, progress_emitter(app))
    })
    .await
}

/// Push a local branch to a remote, emitting progress events.
#[tauri::command]
pub async fn push_remote(
    remote: String,
    branch: String,
    username: Option<String>,
    password: Option<String>,
    app: AppHandle,
    state: State<'_, AppState>,
) -> AppResult<RemoteOutcome> {
    let path = active_path(&state)?;
    let credentials = Credentials { username, password };
    run_blocking(move || {
        let repo = repository::open(&path)?;
        remote::push(&repo, &remote, &branch, credentials, progress_emitter(app))
    })
    .await
}

/// Run blocking `git2` work off the main thread and flatten the join result.
async fn run_blocking<F>(work: F) -> AppResult<RemoteOutcome>
where
    F: FnOnce() -> AppResult<RemoteOutcome> + Send + 'static,
{
    tauri::async_runtime::spawn_blocking(work)
        .await
        .map_err(|error| AppError::Internal(format!("remote task failed to run: {error}")))?
}

/// Build a progress callback that emits each update on [`PROGRESS_EVENT`].
fn progress_emitter(app: AppHandle) -> impl FnMut(RemoteProgress) {
    move |progress| {
        let _ = app.emit(PROGRESS_EVENT, progress);
    }
}
