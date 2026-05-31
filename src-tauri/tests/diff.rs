//! Integration tests for the file diff viewer.

mod common;

use mitrium_lib::error::ErrorKind;
use mitrium_lib::git::diff;
use mitrium_lib::models::DiffLineKind;

#[test]
fn produces_hunks_for_a_modified_file() {
    let test = common::init_empty();
    common::commit_file(&test, "a.txt", "one\ntwo\nthree\n", "feat: initial");
    let oid = common::commit_file(&test, "a.txt", "one\nTWO\nthree\n", "feat: edit");
    let commit = test.repo.find_commit(oid).expect("commit");

    let file_diff = diff::file_diff(&test.repo, &commit, "a.txt").expect("diff");
    assert_eq!(file_diff.path, "a.txt");
    assert!(!file_diff.is_binary);
    assert!(!file_diff.hunks.is_empty());

    let lines: Vec<&DiffLineKind> = file_diff
        .hunks
        .iter()
        .flat_map(|h| h.lines.iter().map(|l| &l.kind))
        .collect();
    assert!(lines.contains(&&DiffLineKind::Addition));
    assert!(lines.contains(&&DiffLineKind::Deletion));
    assert!(lines.contains(&&DiffLineKind::Context));
}

#[test]
fn additions_carry_new_line_numbers() {
    let test = common::init_empty();
    let oid = common::commit_file(&test, "a.txt", "alpha\nbeta\n", "feat: add");
    let commit = test.repo.find_commit(oid).expect("commit");

    let file_diff = diff::file_diff(&test.repo, &commit, "a.txt").expect("diff");
    let first_hunk = &file_diff.hunks[0];
    let added: Vec<&_> = first_hunk
        .lines
        .iter()
        .filter(|l| l.kind == DiffLineKind::Addition)
        .collect();
    assert_eq!(added.len(), 2);
    assert_eq!(added[0].new_lineno, Some(1));
    assert!(added[0].old_lineno.is_none());
    assert_eq!(added[0].content, "alpha");
}

#[test]
fn reports_a_file_not_in_the_commit() {
    let test = common::init_empty();
    let oid = common::commit_file(&test, "a.txt", "x\n", "feat: add");
    let commit = test.repo.find_commit(oid).expect("commit");
    let error = diff::file_diff(&test.repo, &commit, "missing.txt").expect_err("should fail");
    assert_eq!(error.kind(), ErrorKind::NotFound);
}
