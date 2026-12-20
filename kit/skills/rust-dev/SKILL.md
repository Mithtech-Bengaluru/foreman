---
name: rust-dev
description: Rules for Rust work, including Tauri desktop and mobile apps, servers, CLIs and core crates. Use for any change in a Cargo workspace.
---

# rust-dev

## Before building
1. Grep the index (`.claude/index/rust.txt`: crates, public types, routes) before reading code.
2. Find the owning crate (rules E03 and R01).

## Gate
- While working: `cargo check -p <crate>`, then `node <kit>/scripts/test-changed.mjs`.
- Before push: `node <kit>/scripts/gate.mjs`. A repo's own gate must cover format, Clippy (repo config, no warnings) and all tests.

## Rules
<!-- kit-rules:rust:start -->
- R01: Keep core crates free of network and connector dependencies.
- R02: Use no `unwrap` or `todo!()` on feature paths. Set the Clippy lints `unwrap_used` and `todo` in the workspace file.
- R05: Keep Tauri commands as thin wrappers over core. Commit the generated TypeScript types.
<!-- kit-rules:rust:end -->

## Gotchas (from lessons)
<!-- kit-lessons:rust:start -->
- Search: before you build and when something fails, search the 11 lessons by topic: `rg -i '<topic>' <kit>/skills/rust-dev/reference.md`.
<!-- kit-lessons:rust:end -->
