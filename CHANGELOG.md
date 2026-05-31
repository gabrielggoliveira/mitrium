# Changelog

All notable changes to Mitrium will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Fixed

- fix: run fetch/pull/push off the main thread so blocking network I/O no
  longer freezes the UI window

## [0.1.0] - 2026-05-31

### Added

- chore: initialize repository with `.gitignore`, `LICENSE`, `README` skeleton and `CHANGELOG`
- chore: scaffold Tauri v2 + React + TypeScript + Vite project structure
- chore: configure ESLint, Prettier, rustfmt, clippy and EditorConfig
- ci: add GitHub Actions workflow for lint, format, test and Tauri build
- feat: add `AppError` type with serializable error kinds and conversions
- feat: add repository open and clone backend commands with credential support
- feat: add recent repositories persistence via the Tauri store plugin
- feat: add welcome screen with open, clone and recent repositories UI
- feat: add commit graph data fetching with reference decorations (backend)
- feat: render the commit graph with branch lanes in SVG (frontend)
- feat: add branch list, create, rename, delete and checkout commands (backend)
- feat: add branch sidebar UI with create, rename, delete and checkout
- feat: add commit details panel with metadata and changed-file stats
- feat: add unified file diff viewer with added/removed line coloring
- feat: add staging area status, stage/unstage and commit commands (backend)
- feat: add staging area UI with history/changes view toggle and commit box
- feat: add fetch, pull and push with progress events (backend + frontend)
- test: add backend integration tests covering the Git command layer and state
- test: add Vitest unit tests for stores, helpers and UI components
- docs: complete README with features, build instructions and contributing guide
