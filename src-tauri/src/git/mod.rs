//! Git operations backed by [`git2`].
//!
//! Each submodule exposes pure functions that accept an open
//! [`git2::Repository`] (or a path) and return serializable models. Keeping the
//! Git logic free of Tauri types makes it directly unit-testable.

pub mod auth;
pub mod branch;
pub mod commit;
pub mod diff;
pub mod graph;
pub mod remote;
pub mod repository;
pub mod status;
