//! Integration tests for the shared application state used by every command.

mod common;

use mitrium_lib::error::ErrorKind;
use mitrium_lib::state::{open_at, AppState};

#[test]
fn open_active_fails_without_an_active_repository() {
    let state = AppState::new();
    let error = state.open_active().err().expect("no repo set");
    assert_eq!(error.kind(), ErrorKind::InvalidInput);
}

#[test]
fn set_and_read_active_path() {
    let test = common::init_empty();
    let state = AppState::new();
    state
        .set_active(test.path().to_path_buf())
        .expect("set active");

    let active = state.active_path().expect("read active");
    assert_eq!(active.as_deref(), Some(test.path()));
}

#[test]
fn open_active_opens_the_recorded_repository() {
    let test = common::init_empty();
    common::commit_file(&test, "a.txt", "x", "feat: add");

    let state = AppState::new();
    state
        .set_active(test.path().to_path_buf())
        .expect("set active");

    let repo = state.open_active().expect("open active");
    assert!(repo.path().exists());
}

#[test]
fn open_at_opens_an_explicit_path() {
    let test = common::init_empty();
    common::commit_file(&test, "a.txt", "x", "feat: add");
    let repo = open_at(test.path()).expect("open at path");
    assert!(!repo.is_bare());
}

#[test]
fn open_at_rejects_a_non_repository() {
    let dir = tempfile::TempDir::new().expect("temp dir");
    let error = open_at(dir.path()).err().expect("not a repo");
    assert_eq!(error.kind(), ErrorKind::InvalidPath);
}
