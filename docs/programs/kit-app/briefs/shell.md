# Brief: shell
- Program: kit-app | Wave: 1 | Owner: session
- Route: feature | Reason: Tauri shell with UI screens
- Floor: none
- Token estimate: 500k

## Goal
Build the Tauri 2 desktop app that installs the kit and shows Foreman in its own window on macOS, Windows and Linux.

## Requirement IDs
- KA-01: one Tauri 2 app for macOS (arm64, x64), Windows x64, Linux x64.
- KA-02: Foreman in the app window.
- KA-03: tray with "what needs me" counts.
- KA-04: first run installs the kit or uses an existing clone (ADR-001).
- KA-05: bundled Node 22 sidecar (ADR-002).
- KA-06: Tauri updater with signed update files.
- KA-07: local build scripts, no GitHub Actions.

## Owned files
```owns
app/src-tauri/**
app/scripts/**
app/README.md
kit/foreman.mjs
kit/scripts/programs.mjs
kit/install.mjs
kit/tests/run.mjs
```

## Contracts to read (read-only)
```contracts
docs/programs/kit-app/modules/shell/G1.md
docs/programs/kit-app/modules/shell/G2.html
docs/programs/kit-app/adr/*.md
```

## Constraints
- Keep Tauri commands thin (R05). Foreman logic stays in `kit/foreman.mjs`.
- Follow the approved wireframe `G2.html`. Show the owner only screens that differ from it.
- Reuse the updater setup pattern of `mithtech-voigen`. Read it; do not edit it.
- Add `--port 0` (free port) to foreman.mjs, `--json` to `programs.mjs pending`, `--from-app` to install.mjs.
- `--from-app` prints machine-readable step lines and never asks a question.
- Generate the updater key pair outside the repo. Keep the private key out of git (E10). Ask the owner where it lives.
- Add no dependency beyond Tauri 2, its updater and tray plugins, and serde. Ask for anything else.
- Do not edit `app/Cargo.toml` (workspace seam). Write needed workspace changes in your final report.

## Hard rules
- Never bypass a hook or the guard.
- Never delete data, rows or folders. Report what should be deleted.
- Do not revert files or remove worktrees in probes. Use a fresh scratch folder and list leftovers.
- Work only in your own worktree. Use a temp folder named after the unit and free ports per run.
- Run Rust builds inside a heavy slot (P01).

## Done criteria
- Every requirement ID above has code and a test.
- A macOS .dmg and a Linux .AppImage and .deb are built locally.
- On this Mac the app installs into a sandbox home and opens Foreman in its window.
- The Linux build runs in Docker without Node installed.

## Worker tests
`node kit/scripts/test-changed.mjs`, then `cargo test --manifest-path app/src-tauri/Cargo.toml` and `cargo clippy -- -D warnings`

## Gate command
`node kit/scripts/gate.mjs`
