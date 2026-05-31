//! Mitrium library crate.
//!
//! Hosts the Tauri application runtime, Git operations and the command layer
//! exposed to the React frontend. The binary crate ([`main`](../main/index.html))
//! is a thin wrapper around [`run`].

pub mod commands;
pub mod error;
pub mod git;
pub mod models;
pub mod state;

use state::AppState;

/// Build and run the Tauri application.
///
/// Registers the plugins, shared state and command handlers, then blocks until
/// the main window is closed.
pub fn run() {
    let result = tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_store::Builder::default().build())
        .manage(AppState::new())
        .invoke_handler(tauri::generate_handler![
            commands::repository::open_repository,
            commands::repository::clone_repository,
            commands::repository::current_repository,
            commands::graph::commit_graph,
            commands::branch::list_branches,
            commands::branch::create_branch,
            commands::branch::rename_branch,
            commands::branch::delete_branch,
            commands::branch::checkout_branch,
            commands::commit::commit_details,
            commands::diff::file_diff,
            commands::status::working_status,
            commands::status::stage_file,
            commands::status::stage_all,
            commands::status::unstage_file,
            commands::status::unstage_all,
            commands::status::commit_changes,
            commands::status::working_file_diff,
            commands::remote::list_remotes,
            commands::remote::fetch_remote,
            commands::remote::pull_remote,
            commands::remote::push_remote,
        ])
        .run(tauri::generate_context!());

    if let Err(error) = result {
        eprintln!("fatal: error while running Mitrium application: {error}");
        std::process::exit(1);
    }
}
