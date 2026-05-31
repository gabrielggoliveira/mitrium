//! Integration tests for commit detail inspection.

mod common;

use mitrium_lib::error::ErrorKind;
use mitrium_lib::git::commit;
use mitrium_lib::models::FileStatus;

#[test]
fn reports_full_metadata_and_message_body() {
    let test = common::init_empty();
    let oid = common::commit_file(
        &test,
        "a.txt",
        "line\n",
        "feat: add file\n\nthis is the body",
    );

    let detail = commit::commit_details(&test.repo, &oid.to_string()).expect("detail");
    assert_eq!(detail.summary, "feat: add file");
    assert_eq!(detail.body, "this is the body");
    assert_eq!(detail.author_name, "Test User");
    assert_eq!(detail.author_email, "test@example.com");
    assert!(detail.parents.is_empty());
}

#[test]
fn reports_added_file_for_root_commit() {
    let test = common::init_empty();
    let oid = common::commit_file(&test, "a.txt", "one\ntwo\n", "feat: add");

    let detail = commit::commit_details(&test.repo, &oid.to_string()).expect("detail");
    assert_eq!(detail.files.len(), 1);
    let file = &detail.files[0];
    assert_eq!(file.path, "a.txt");
    assert_eq!(file.status, FileStatus::Added);
    assert_eq!(file.insertions, 2);
    assert_eq!(file.deletions, 0);
    assert_eq!(detail.total_insertions, 2);
}

#[test]
fn reports_modification_stats_against_parent() {
    let test = common::init_empty();
    common::commit_file(&test, "a.txt", "one\ntwo\nthree\n", "feat: initial");
    let oid = common::commit_file(&test, "a.txt", "one\nTWO\nthree\nfour\n", "feat: edit");

    let detail = commit::commit_details(&test.repo, &oid.to_string()).expect("detail");
    let file = &detail.files[0];
    assert_eq!(file.status, FileStatus::Modified);
    assert_eq!(file.path, "a.txt");
    assert!(file.insertions >= 1);
    assert!(file.deletions >= 1);
    assert_eq!(detail.parents.len(), 1);
}

#[test]
fn rejects_invalid_commit_id() {
    let test = common::init_empty();
    common::commit_file(&test, "a.txt", "x", "feat: add");
    let error = commit::commit_details(&test.repo, "not-a-hash").expect_err("should fail");
    assert_eq!(error.kind(), ErrorKind::InvalidInput);
}

#[test]
fn reports_missing_commit() {
    let test = common::init_empty();
    common::commit_file(&test, "a.txt", "x", "feat: add");
    let missing = "0".repeat(40);
    let error = commit::commit_details(&test.repo, &missing).expect_err("should fail");
    assert_eq!(error.kind(), ErrorKind::NotFound);
}
