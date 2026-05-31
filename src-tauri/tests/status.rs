//! Integration tests for the staging area and commit workflow.

mod common;

use mitrium_lib::error::ErrorKind;
use mitrium_lib::git::status;
use mitrium_lib::models::FileStatus;

#[test]
fn reports_untracked_files_as_unstaged() {
    let test = common::init_empty();
    common::commit_file(&test, "tracked.txt", "x", "feat: base");
    common::write_file(&test, "new.txt", "hello");

    let result = status::status(&test.repo).expect("status");
    assert!(result.staged.is_empty());
    let entry = result
        .unstaged
        .iter()
        .find(|e| e.path == "new.txt")
        .expect("untracked entry");
    assert!(entry.is_untracked);
    assert_eq!(entry.status, FileStatus::Added);
}

#[test]
fn stages_and_unstages_a_file() {
    let test = common::init_empty();
    common::commit_file(&test, "base.txt", "x", "feat: base");
    common::write_file(&test, "added.txt", "content");

    status::stage_path(&test.repo, "added.txt").expect("stage");
    let staged = status::status(&test.repo).expect("status");
    assert!(staged.staged.iter().any(|e| e.path == "added.txt"));

    status::unstage_path(&test.repo, "added.txt").expect("unstage");
    let unstaged = status::status(&test.repo).expect("status");
    assert!(!unstaged.staged.iter().any(|e| e.path == "added.txt"));
    assert!(unstaged.unstaged.iter().any(|e| e.path == "added.txt"));
}

#[test]
fn stage_all_then_unstage_all() {
    let test = common::init_empty();
    common::commit_file(&test, "base.txt", "x", "feat: base");
    common::write_file(&test, "a.txt", "a");
    common::write_file(&test, "b.txt", "b");

    status::stage_all(&test.repo).expect("stage all");
    let staged = status::status(&test.repo).expect("status");
    assert_eq!(staged.staged.len(), 2);

    status::unstage_all(&test.repo).expect("unstage all");
    let after = status::status(&test.repo).expect("status");
    assert!(after.staged.is_empty());
    assert_eq!(after.unstaged.len(), 2);
}

#[test]
fn commits_staged_changes() {
    let test = common::init_empty();
    common::commit_file(&test, "base.txt", "x", "feat: base");
    common::write_file(&test, "feature.txt", "new feature");

    status::stage_path(&test.repo, "feature.txt").expect("stage");
    let id = status::commit(&test.repo, "feat: add feature").expect("commit");

    let head = test
        .repo
        .head()
        .expect("head")
        .peel_to_commit()
        .expect("commit");
    assert_eq!(head.id().to_string(), id);
    assert_eq!(head.summary(), Some("feat: add feature"));
    let clean = status::status(&test.repo).expect("status");
    assert!(clean.staged.is_empty());
}

#[test]
fn rejects_empty_commit_message() {
    let test = common::init_empty();
    common::commit_file(&test, "base.txt", "x", "feat: base");
    let error = status::commit(&test.repo, "   ").expect_err("should reject");
    assert_eq!(error.kind(), ErrorKind::InvalidInput);
}

#[test]
fn rejects_commit_with_nothing_staged() {
    let test = common::init_empty();
    common::commit_file(&test, "base.txt", "x", "feat: base");
    let error = status::commit(&test.repo, "feat: nothing").expect_err("should reject");
    assert_eq!(error.kind(), ErrorKind::Conflict);
}

#[test]
fn deletes_staged_file_when_removed_from_workdir() {
    let test = common::init_empty();
    common::commit_file(&test, "gone.txt", "x", "feat: base");
    std::fs::remove_file(test.path().join("gone.txt")).expect("remove file");

    status::stage_path(&test.repo, "gone.txt").expect("stage deletion");
    let staged = status::status(&test.repo).expect("status");
    let entry = staged
        .staged
        .iter()
        .find(|e| e.path == "gone.txt")
        .expect("staged deletion");
    assert_eq!(entry.status, FileStatus::Deleted);
}
