//! Tauri command handlers exposed to the frontend.
//!
//! Commands are thin adapters: they translate request arguments into calls to
//! the [`crate::git`] layer and return serializable [`crate::models`] types.

pub mod branch;
pub mod commit;
pub mod diff;
pub mod graph;
pub mod remote;
pub mod repository;
pub mod status;
