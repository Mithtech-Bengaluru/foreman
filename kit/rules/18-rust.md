# Rust
- group: rust
- skill: rust-dev

## R01
Keep core crates free of network and connector dependencies.

## R02
Use no `unwrap` or `todo!()` on feature paths. Set the Clippy lints `unwrap_used` and `todo` in the workspace file.

## R05
Keep Tauri commands as thin wrappers over core. Commit the generated TypeScript types.
