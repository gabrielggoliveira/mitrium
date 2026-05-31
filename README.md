# Mitrium

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![CI](https://github.com/gabrieloliveira/mitrium/actions/workflows/ci.yml/badge.svg)](./.github/workflows/ci.yml)
[![Tauri](https://img.shields.io/badge/Tauri-v2-24C8DB?logo=tauri&logoColor=white)](https://tauri.app)
[![Built with Rust](https://img.shields.io/badge/Rust-stable-orange?logo=rust&logoColor=white)](https://www.rust-lang.org)

**Mitrium** is a modern, cross-platform desktop Git repository manager built with
**Rust**, **Tauri v2**, **React** and **TypeScript**. It pairs a fast, safe Rust
backend (powered by [`git2`](https://docs.rs/git2)) with a polished React UI for
exploring and managing your repositories.

## Features

- **Repository management** — open a local repository or clone a remote one over
  HTTPS or SSH, with a persisted list of recently opened repositories.
- **Commit graph** — an SVG branch graph rendering commits, branches and tags
  with author, relative date, short hash and reference decorations.
- **Branch management** — list local and remote branches, see the current
  `HEAD`, and create, rename, delete and checkout branches.
- **Commit details** — full metadata (hash, author, date, message, parents) and
  the list of changed files with per-file `+`/`-` statistics.
- **File diff viewer** — a unified diff with syntax-aware line coloring
  (green for additions, red for deletions) and old/new line numbers.
- **Stage & commit** — review untracked, modified and staged changes, stage or
  unstage individual files or everything at once, and commit with a message.
- **Remote operations** — fetch, pull (fast-forward) and push with live
  progress feedback streamed over Tauri events.

## Screenshots

> _Screenshots placeholder — add captures of the welcome screen, commit graph,
> diff viewer and staging area here._

| Welcome screen | Commit graph | Staging area |
| -------------- | ------------ | ------------ |
| _coming soon_  | _coming soon_ | _coming soon_ |

## Prerequisites

- **Rust** (stable, 1.77+) and Cargo — install via [rustup](https://rustup.rs).
- **Node.js** 20+ and npm.
- **Tauri v2 system dependencies** for your platform — see the
  [official guide](https://v2.tauri.app/start/prerequisites/). On Debian/Ubuntu:

  ```bash
  sudo apt-get install -y libwebkit2gtk-4.1-dev libappindicator3-dev \
    librsvg2-dev patchelf build-essential libssl-dev
  ```

  On Arch Linux:

  ```bash
  sudo pacman -S --needed webkit2gtk-4.1 base-devel curl wget file openssl \
    libappindicator-gtk3 librsvg
  ```

## Getting started

```bash
# 1. Install frontend dependencies
npm install

# 2. Run the app in development (hot-reloading frontend + Rust backend)
npm run tauri dev
```

## Build

Produce a release binary and platform installers:

```bash
npm run tauri build
```

The bundled artifacts are written to `src-tauri/target/release/bundle/`.

You can also build the pieces individually:

```bash
npm run build                       # type-check + bundle the frontend
cargo build --release --manifest-path src-tauri/Cargo.toml
```

## Testing & quality

Frontend:

```bash
npm run lint          # ESLint (zero warnings enforced)
npm run format:check  # Prettier
npm run typecheck     # tsc --noEmit
npm run test          # Vitest unit/component tests
```

Backend (run from `src-tauri/`):

```bash
cargo fmt --all -- --check        # rustfmt
cargo clippy --all-targets -- -D warnings
cargo test                        # integration + unit tests
```

## Project structure

```
mitrium/
├── src/                      # React + TypeScript frontend
│   ├── components/           # UI components (graph, diff, branches, staging…)
│   ├── stores/               # Zustand stores
│   ├── lib/                  # Tauri invoke wrappers, layout & formatting helpers
│   └── types/                # Shared TypeScript types mirroring backend models
├── src-tauri/                # Rust + Tauri backend
│   ├── src/
│   │   ├── commands/         # Tauri command handlers
│   │   ├── git/              # git2-backed operations (Tauri-agnostic)
│   │   ├── error.rs          # Serializable AppError type
│   │   ├── models.rs         # Serde DTOs shared with the frontend
│   │   └── state.rs          # Shared application state
│   └── tests/                # Backend integration tests
└── .github/workflows/ci.yml  # Lint, format, test and cross-platform build
```

### Architecture notes

- Every Tauri command has typed inputs/outputs via `serde`, and every error is
  the custom [`AppError`](./src-tauri/src/error.rs) type, which serializes to a
  `{ kind, message }` shape the frontend can branch on.
- The `git` module is free of Tauri types so it can be unit-tested directly; the
  `commands` module is a thin adapter that injects state and emits events.
- `git2::Repository` is not `Sync`, so the active repository **path** is stored
  in state and the repository is re-opened per command.

## Contributing

Contributions are welcome! To keep history clean and the project buildable:

1. **Branch** off `main` and keep changes focused.
2. **Conventional Commits** — every commit message must follow
   [Conventional Commits](https://www.conventionalcommits.org): `feat:`, `fix:`,
   `chore:`, `test:`, `docs:`, `refactor:`, `ci:`. Use the imperative mood and
   keep the subject concise (e.g. `feat: add branch checkout command`).
3. **Keep it green** — every commit must leave the project buildable and all of
   the following must pass before you open a PR:
   - `npm run lint`, `npm run typecheck`, `npm run test`
   - `cargo fmt --all -- --check`, `cargo clippy --all-targets -- -D warnings`,
     `cargo test`
4. **No `unwrap()`/`expect()`** in production Rust (tests excepted) and **no
   `any`** in TypeScript — both are enforced by the linters.
5. **Update [`CHANGELOG.md`](./CHANGELOG.md)** under `[Unreleased]` describing
   what you added, changed, fixed or removed.
6. **Tests** — add backend tests in `src-tauri/tests/` and frontend tests with
   Vitest for new behavior.

## License

Licensed under the [MIT License](./LICENSE).
