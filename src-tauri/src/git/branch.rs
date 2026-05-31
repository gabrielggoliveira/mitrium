//! Branch listing and management (create, rename, delete, checkout).

use git2::{build::CheckoutBuilder, BranchType, Repository};

use crate::error::{AppError, AppResult};
use crate::models::BranchInfo;

/// List all local and remote-tracking branches.
///
/// Remote symbolic refs such as `origin/HEAD` are skipped. Ahead/behind counts
/// are computed for local branches that track an upstream.
///
/// # Errors
///
/// Returns an error if branch enumeration fails.
pub fn list_branches(repo: &Repository) -> AppResult<Vec<BranchInfo>> {
    let mut branches = Vec::new();

    for item in repo.branches(None)? {
        let (branch, branch_type) = item?;
        let Some(name) = branch.name()?.map(str::to_string) else {
            continue;
        };

        // Skip the remote's symbolic HEAD pointer.
        if branch_type == BranchType::Remote && name.ends_with("/HEAD") {
            continue;
        }

        let reference = branch.get();
        let full_name = reference.name().unwrap_or("").to_string();
        let target_id = reference
            .peel_to_commit()
            .ok()
            .map(|commit| commit.id().to_string());

        let is_remote = branch_type == BranchType::Remote;
        let is_head = !is_remote && branch.is_head();

        let upstream = branch
            .upstream()
            .ok()
            .and_then(|up| up.name().ok().flatten().map(str::to_string));

        let (ahead, behind) = ahead_behind(repo, &branch).unwrap_or((0, 0));

        branches.push(BranchInfo {
            name,
            full_name,
            is_head,
            is_remote,
            upstream,
            ahead,
            behind,
            target_id,
        });
    }

    branches.sort_by(|a, b| {
        a.is_remote
            .cmp(&b.is_remote)
            .then_with(|| a.name.cmp(&b.name))
    });

    Ok(branches)
}

/// Compute how many commits a local branch is ahead/behind its upstream.
fn ahead_behind(repo: &Repository, branch: &git2::Branch<'_>) -> AppResult<(usize, usize)> {
    let local_oid = branch
        .get()
        .target()
        .ok_or_else(|| AppError::Git("branch has no target".into()))?;
    let upstream = branch.upstream()?;
    let upstream_oid = upstream
        .get()
        .target()
        .ok_or_else(|| AppError::Git("upstream has no target".into()))?;
    Ok(repo.graph_ahead_behind(local_oid, upstream_oid)?)
}

/// Create a new branch named `name` pointing at `target` (a revspec) or at the
/// current `HEAD` when `target` is `None`.
///
/// # Errors
///
/// Returns [`AppError::Conflict`] if a branch with the same name already exists.
pub fn create_branch(repo: &Repository, name: &str, target: Option<&str>) -> AppResult<()> {
    if name.trim().is_empty() {
        return Err(AppError::InvalidInput("branch name is empty".into()));
    }

    let commit = match target {
        Some(rev) => repo.revparse_single(rev)?.peel_to_commit()?,
        None => repo.head()?.peel_to_commit()?,
    };

    repo.branch(name, &commit, false)?;
    Ok(())
}

/// Rename a local branch from `old_name` to `new_name`.
///
/// # Errors
///
/// Returns an error if the source branch does not exist or the target name is
/// already taken.
pub fn rename_branch(repo: &Repository, old_name: &str, new_name: &str) -> AppResult<()> {
    if new_name.trim().is_empty() {
        return Err(AppError::InvalidInput("new branch name is empty".into()));
    }
    let mut branch = repo.find_branch(old_name, BranchType::Local)?;
    branch.rename(new_name, false)?;
    Ok(())
}

/// Delete a local branch.
///
/// # Errors
///
/// Returns [`AppError::Conflict`] when attempting to delete the checked-out
/// branch.
pub fn delete_branch(repo: &Repository, name: &str) -> AppResult<()> {
    let mut branch = repo.find_branch(name, BranchType::Local)?;
    if branch.is_head() {
        return Err(AppError::Conflict(
            "cannot delete the currently checked-out branch".into(),
        ));
    }
    branch.delete()?;
    Ok(())
}

/// Check out a branch, updating the working tree and `HEAD`.
///
/// Accepts a local branch name. When given a remote-tracking branch such as
/// `origin/feature`, a local branch tracking it is created and checked out.
///
/// # Errors
///
/// Returns [`AppError::Conflict`] if local changes would be overwritten.
pub fn checkout_branch(repo: &Repository, name: &str) -> AppResult<()> {
    if let Ok(branch) = repo.find_branch(name, BranchType::Local) {
        let refname = branch
            .get()
            .name()
            .ok_or_else(|| AppError::Git("branch reference has no name".into()))?
            .to_string();
        let tree = branch.get().peel_to_tree()?;
        let mut checkout = CheckoutBuilder::new();
        repo.checkout_tree(tree.as_object(), Some(&mut checkout))?;
        repo.set_head(&refname)?;
        return Ok(());
    }

    if let Ok(remote_branch) = repo.find_branch(name, BranchType::Remote) {
        let commit = remote_branch.get().peel_to_commit()?;
        let local_name = name
            .split_once('/')
            .map(|(_, rest)| rest)
            .unwrap_or(name)
            .to_string();

        let mut local = repo.branch(&local_name, &commit, false)?;
        local.set_upstream(Some(name))?;

        let refname = format!("refs/heads/{local_name}");
        let tree = commit.tree()?;
        let mut checkout = CheckoutBuilder::new();
        repo.checkout_tree(tree.as_object(), Some(&mut checkout))?;
        repo.set_head(&refname)?;
        return Ok(());
    }

    Err(AppError::NotFound(format!("branch not found: {name}")))
}
