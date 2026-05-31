//! Mitrium library crate.
//!
//! Hosts the Tauri application runtime, Git operations and the command layer
//! exposed to the React frontend. The binary crate ([`main`](../main/index.html))
//! is a thin wrapper around [`run`].

pub mod error;

/// Build and run the Tauri application.
///
/// Registers the plugins and command handlers, then blocks until the main
/// window is closed.
pub fn run() {
    let result = tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_store::Builder::default().build())
        .run(tauri::generate_context!());

    if let Err(error) = result {
        eprintln!("fatal: error while running Mitrium application: {error}");
        std::process::exit(1);
    }
}
