//! Integration tests for branch management.

mod common;

use mitrium_lib::error::ErrorKind;
use mitrium_lib::git::branch;

#[test]
fn lists_the_default_branch_as_head() {
    let test = common::init_empty();
    common::commit_file(&test, "a.txt", "1", "feat: first");

    let branches = branch::list_branches(&test.repo).expect("list");
    assert_eq!(branches.len(), 1);
    let head = &branches[0];
    assert!(head.is_head);
    assert!(!head.is_remote);
    assert!(head.target_id.is_some());
}

#[test]
fn creates_a_branch_from_head() {
    let test = common::init_empty();
    common::commit_file(&test, "a.txt", "1", "feat: first");

    branch::create_branch(&test.repo, "feature", None).expect("create");
    let names: Vec<String> = branch::list_branches(&test.repo)
        .expect("list")
        .into_iter()
        .map(|b| b.name)
        .collect();
    assert!(names.contains(&"feature".to_string()));
}

#[test]
fn rejects_empty_branch_name() {
    let test = common::init_empty();
    common::commit_file(&test, "a.txt", "1", "feat: first");
    let error = branch::create_branch(&test.repo, "  ", None).expect_err("should reject");
    assert_eq!(error.kind(), ErrorKind::InvalidInput);
}

#[test]
fn renames_a_branch() {
    let test = common::init_empty();
    common::commit_file(&test, "a.txt", "1", "feat: first");
    branch::create_branch(&test.repo, "old", None).expect("create");

    branch::rename_branch(&test.repo, "old", "renamed").expect("rename");
    let names: Vec<String> = branch::list_branches(&test.repo)
        .expect("list")
        .into_iter()
        .map(|b| b.name)
        .collect();
    assert!(names.contains(&"renamed".to_string()));
    assert!(!names.contains(&"old".to_string()));
}

#[test]
fn deletes_a_non_head_branch() {
    let test = common::init_empty();
    common::commit_file(&test, "a.txt", "1", "feat: first");
    branch::create_branch(&test.repo, "scratch", None).expect("create");

    branch::delete_branch(&test.repo, "scratch").expect("delete");
    let names: Vec<String> = branch::list_branches(&test.repo)
        .expect("list")
        .into_iter()
        .map(|b| b.name)
        .collect();
    assert!(!names.contains(&"scratch".to_string()));
}

#[test]
fn refuses_to_delete_the_head_branch() {
    let test = common::init_empty();
    common::commit_file(&test, "a.txt", "1", "feat: first");
    let head = branch::list_branches(&test.repo).expect("list")[0]
        .name
        .clone();

    let error = branch::delete_branch(&test.repo, &head).expect_err("should refuse");
    assert_eq!(error.kind(), ErrorKind::Conflict);
}

#[test]
fn checks_out_an_existing_branch() {
    let test = common::init_empty();
    common::commit_file(&test, "a.txt", "1", "feat: first");
    branch::create_branch(&test.repo, "feature", None).expect("create");

    branch::checkout_branch(&test.repo, "feature").expect("checkout");
    let head = test.repo.head().expect("head");
    assert_eq!(head.shorthand(), Some("feature"));
}

#[test]
fn checkout_reports_missing_branch() {
    let test = common::init_empty();
    common::commit_file(&test, "a.txt", "1", "feat: first");
    let error = branch::checkout_branch(&test.repo, "ghost").expect_err("should fail");
    assert_eq!(error.kind(), ErrorKind::NotFound);
}
