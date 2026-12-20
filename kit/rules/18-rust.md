# Rust
- group: rust
- skill: rust-dev
- purpose: How Claude keeps Rust code safe and simple.

## R01
Keep core crates free of network and connector dependencies.
- title: Keep the core free of network code
- check: check-changed.mjs (report only)

## R02
Use no `unwrap` or `todo!()` on feature paths. Set the Clippy lints `unwrap_used` and `todo` in the workspace file.
- title: Handle every error
- check: check-changed.mjs (report only)

## R05
Keep Tauri commands as thin wrappers over core. Commit the generated TypeScript types.
- title: Keep Tauri commands thin
- check: check-changed.mjs (report only)
