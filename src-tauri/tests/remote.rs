//! Integration tests for remote operations using local file-based remotes.

mod common;

use std::cell::Cell;

use git2::Repository;
use mitrium_lib::git::auth::Credentials;
use mitrium_lib::git::{remote, repository};

/// Clone `source` into a fresh temp directory, returning the temp dir and repo.
fn clone_local(source: &common::TestRepo) -> (tempfile::TempDir, Repository) {
    let dir = tempfile::TempDir::new().expect("temp dir");
    let dest = dir.path().join("clone");
    let url = format!("file://{}", source.path().display());
    repository::clone(&url, &dest, Credentials::default()).expect("clone");
    let repo = Repository::open(&dest).expect("open clone");
    (dir, repo)
}

#[test]
fn lists_origin_after_clone() {
    let source = common::init_empty();
    common::commit_file(&source, "a.txt", "1", "feat: first");
    let (_dir, clone) = clone_local(&source);

    let remotes = remote::list_remotes(&clone).expect("remotes");
    assert!(remotes.contains(&"origin".to_string()));
}

#[test]
fn fetch_reports_progress_and_outcome() {
    let source = common::init_empty();
    common::commit_file(&source, "a.txt", "1", "feat: first");
    let (_dir, clone) = clone_local(&source);

    // New commit on the source after cloning.
    common::commit_file(&source, "b.txt", "2", "feat: second");

    let progress_calls = Cell::new(0u32);
    let outcome = remote::fetch(&clone, "origin", Credentials::default(), |_p| {
        progress_calls.set(progress_calls.get() + 1);
    })
    .expect("fetch");

    assert_eq!(outcome.remote, "origin");
    assert!(progress_calls.get() >= 1);
}

#[test]
fn pull_fast_forwards_new_commits() {
    let source = common::init_empty();
    common::commit_file(&source, "a.txt", "1", "feat: first");
    let (_dir, clone) = clone_local(&source);

    common::commit_file(&source, "b.txt", "2", "feat: second");

    let outcome = remote::pull(&clone, "origin", Credentials::default(), |_p| {}).expect("pull");
    assert!(outcome.changed);

    let workdir = clone.workdir().expect("workdir");
    assert!(workdir.join("b.txt").exists());
}

#[test]
fn pull_reports_up_to_date() {
    let source = common::init_empty();
    common::commit_file(&source, "a.txt", "1", "feat: first");
    let (_dir, clone) = clone_local(&source);

    let outcome = remote::pull(&clone, "origin", Credentials::default(), |_p| {}).expect("pull");
    assert!(!outcome.changed);
    assert_eq!(outcome.message, "Already up to date");
}

#[test]
fn push_updates_a_bare_remote() {
    // Bare repository acting as the remote.
    let remote_dir = tempfile::TempDir::new().expect("temp dir");
    Repository::init_bare(remote_dir.path()).expect("init bare");

    // Working repository with a commit and the bare repo as origin.
    let work = common::init_empty();
    let branch = {
        common::commit_file(&work, "a.txt", "1", "feat: first");
        work.repo
            .head()
            .expect("head")
            .shorthand()
            .expect("branch")
            .to_string()
    };
    work.repo
        .remote("origin", &format!("file://{}", remote_dir.path().display()))
        .expect("add remote");

    let outcome = remote::push(
        &work.repo,
        "origin",
        &branch,
        Credentials::default(),
        |_p| {},
    )
    .expect("push");
    assert!(outcome.changed);

    // The bare remote now has the pushed branch.
    let bare = Repository::open_bare(remote_dir.path()).expect("open bare");
    assert!(bare.find_reference(&format!("refs/heads/{branch}")).is_ok());
}
