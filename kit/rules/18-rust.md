# Rust
- group: rust
- skill: rust-dev

## R01
Keep core crates free of network and connector dependencies.

## R02
Use no unwrap or todo!() on feature paths. Keep clippy clean with the repo's config.

## R04
Limit build parallelism with `CARGO_BUILD_JOBS=4` (or `-j 4`).

## R05
Keep Tauri commands as thin wrappers over core. Commit the generated TypeScript types.
