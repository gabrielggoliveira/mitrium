//! Remote operations: listing remotes, fetch, pull and push.
//!
//! These functions are intentionally free of Tauri types. Progress is reported
//! through a caller-supplied closure so the command layer can translate it into
//! Tauri events.

use git2::{AutotagOption, FetchOptions, PushOptions, RemoteCallbacks, Repository};

use crate::error::{AppError, AppResult};
use crate::git::auth::{credentials_callback, Credentials};
use crate::models::{RemoteOutcome, RemoteProgress};

/// List the names of the repository's configured remotes.
///
/// # Errors
///
/// Returns an error if the remote list cannot be read.
pub fn list_remotes(repo: &Repository) -> AppResult<Vec<String>> {
    let remotes = repo.remotes()?;
    Ok(remotes.iter().flatten().map(str::to_string).collect())
}

/// Fetch updates from `remote_name`, reporting transfer progress.
///
/// # Errors
///
/// Returns [`AppError::Authentication`] or [`AppError::Network`] on transport
/// failures.
pub fn fetch<F>(
    repo: &Repository,
    remote_name: &str,
    credentials: Credentials,
    mut on_progress: F,
) -> AppResult<RemoteOutcome>
where
    F: FnMut(RemoteProgress),
{
    let mut remote = repo.find_remote(remote_name)?;

    let mut callbacks = RemoteCallbacks::new();
    callbacks.credentials(credentials_callback(credentials));
    callbacks.transfer_progress(move |stats| {
        on_progress(RemoteProgress {
            operation: "fetch".into(),
            phase: "Receiving objects".into(),
            received: stats.received_objects(),
            total: stats.total_objects(),
            bytes: stats.received_bytes(),
        });
        true
    });

    let mut options = FetchOptions::new();
    options.remote_callbacks(callbacks);
    options.download_tags(AutotagOption::All);

    let refspecs: Vec<String> = remote
        .fetch_refspecs()?
        .iter()
        .flatten()
        .map(str::to_string)
        .collect();
    remote.fetch(&refspecs, Some(&mut options), None)?;

    let stats = remote.stats();
    Ok(RemoteOutcome {
        remote: remote_name.to_string(),
        message: format!(
            "Fetched {} object(s) ({} bytes)",
            stats.total_objects(),
            stats.received_bytes()
        ),
        changed: stats.received_objects() > 0,
    })
}

/// Fetch and then fast-forward the current branch from its upstream.
///
/// Only fast-forward merges are performed. When a real merge would be required,
/// [`AppError::Conflict`] is returned so the user can resolve it manually.
///
/// # Errors
///
/// Returns transport or conflict errors as appropriate.
pub fn pull<F>(
    repo: &Repository,
    remote_name: &str,
    credentials: Credentials,
    on_progress: F,
) -> AppResult<RemoteOutcome>
where
    F: FnMut(RemoteProgress),
{
    fetch(repo, remote_name, credentials, on_progress)?;

    let fetch_head = repo.find_reference("FETCH_HEAD")?;
    let fetch_commit = repo.reference_to_annotated_commit(&fetch_head)?;
    let (analysis, _) = repo.merge_analysis(&[&fetch_commit])?;

    if analysis.is_up_to_date() {
        return Ok(RemoteOutcome {
            remote: remote_name.to_string(),
            message: "Already up to date".into(),
            changed: false,
        });
    }

    if analysis.is_fast_forward() {
        let mut head = repo.head()?;
        let name = head
            .name()
            .ok_or_else(|| AppError::Git("HEAD has no name".into()))?
            .to_string();
        let target = fetch_commit.id();

        let reflog = format!("pull: fast-forward to {target}");
        head.set_target(target, &reflog)?;
        repo.set_head(&name)?;
        repo.checkout_head(Some(git2::build::CheckoutBuilder::default().force()))?;

        return Ok(RemoteOutcome {
            remote: remote_name.to_string(),
            message: format!("Fast-forwarded to {}", &target.to_string()[..7]),
            changed: true,
        });
    }

    Err(AppError::Conflict(
        "the branch has diverged; a manual merge or rebase is required".into(),
    ))
}

/// Push the given local `branch` to `remote_name`, reporting progress.
///
/// # Errors
///
/// Returns [`AppError::Authentication`] on auth failures or [`AppError::Git`]
/// if the remote rejects the update.
pub fn push<F>(
    repo: &Repository,
    remote_name: &str,
    branch: &str,
    credentials: Credentials,
    mut on_progress: F,
) -> AppResult<RemoteOutcome>
where
    F: FnMut(RemoteProgress),
{
    let mut remote = repo.find_remote(remote_name)?;

    let mut callbacks = RemoteCallbacks::new();
    callbacks.credentials(credentials_callback(credentials));
    callbacks.push_transfer_progress(move |current, total, bytes| {
        on_progress(RemoteProgress {
            operation: "push".into(),
            phase: "Writing objects".into(),
            received: current,
            total,
            bytes,
        });
    });

    // Capture any per-reference rejection reported by the server. An `Rc` lets
    // the closure and this scope share ownership without lifetime conflicts.
    let rejection: std::rc::Rc<std::cell::RefCell<Option<String>>> = std::rc::Rc::default();
    let rejection_cb = std::rc::Rc::clone(&rejection);
    callbacks.push_update_reference(move |refname, status| {
        if let Some(message) = status {
            *rejection_cb.borrow_mut() = Some(format!("{refname}: {message}"));
        }
        Ok(())
    });

    let refspec = format!("refs/heads/{branch}:refs/heads/{branch}");
    let mut options = PushOptions::new();
    options.remote_callbacks(callbacks);
    remote.push(&[refspec.as_str()], Some(&mut options))?;
    drop(options);

    if let Some(message) = rejection.borrow().clone() {
        return Err(AppError::Git(format!("push rejected: {message}")));
    }

    Ok(RemoteOutcome {
        remote: remote_name.to_string(),
        message: format!("Pushed {branch} to {remote_name}"),
        changed: true,
    })
}
