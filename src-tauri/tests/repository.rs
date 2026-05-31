//! Integration tests for repository open/clone operations.

mod common;

use mitrium_lib::error::ErrorKind;
use mitrium_lib::git::repository;

#[test]
fn open_discovers_repository_from_subdirectory() {
    let test = common::init_empty();
    common::commit_file(&test, "README.md", "hello", "feat: initial commit");

    let subdir = test.path().join("nested/dir");
    std::fs::create_dir_all(&subdir).expect("create subdir");

    let repo = repository::open(&subdir).expect("should discover repo");
    assert!(repo.path().exists());
}

#[test]
fn open_fails_on_non_repository_path() {
    let dir = tempfile::TempDir::new().expect("temp dir");
    let error = repository::open(dir.path()).err().expect("should fail");
    assert_eq!(error.kind(), ErrorKind::InvalidPath);
}

#[test]
fn open_fails_on_missing_path() {
    let error = repository::open(std::path::Path::new("/this/does/not/exist"))
        .err()
        .expect("fail");
    assert_eq!(error.kind(), ErrorKind::InvalidPath);
}

#[test]
fn repository_info_reports_current_branch() {
    let test = common::init_empty();
    common::commit_file(&test, "file.txt", "content", "feat: add file");

    let info = repository::repository_info(&test.repo).expect("info");
    assert!(!info.is_empty);
    assert!(!info.is_bare);
    assert!(!info.head_detached);
    let branch = info.current_branch.expect("a current branch");
    assert!(branch == "main" || branch == "master", "got {branch}");
}

#[test]
fn repository_info_reports_empty_repository() {
    let test = common::init_empty();
    let info = repository::repository_info(&test.repo).expect("info");
    assert!(info.is_empty);
    assert!(info.current_branch.is_none());
}

#[test]
fn clone_rejects_empty_url() {
    let dir = tempfile::TempDir::new().expect("temp dir");
    let error = repository::clone(
        "",
        &dir.path().join("clone"),
        mitrium_lib::git::auth::Credentials::default(),
    )
    .expect_err("should reject empty url");
    assert_eq!(error.kind(), ErrorKind::InvalidInput);
}

#[test]
fn clone_copies_a_local_repository() {
    let source = common::init_empty();
    common::commit_file(&source, "a.txt", "data", "feat: add a");

    let dest_dir = tempfile::TempDir::new().expect("temp dir");
    let dest = dest_dir.path().join("cloned");
    let url = format!("file://{}", source.path().display());

    let info = repository::clone(&url, &dest, mitrium_lib::git::auth::Credentials::default())
        .expect("clone should succeed");
    assert!(!info.is_empty);
    assert!(dest.join("a.txt").exists());
}
