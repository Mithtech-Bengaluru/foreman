# Plan: kit-app
One Tauri 2 desktop app for the Mithtech kit on macOS, Windows and Linux. Route A (shell) first, route B (Rust hooks) second. Confirmed 2026-12-15.

- Branch: `feat/kit-app`; units in `../mithtech-kit-worktrees/<unit>`.
- Wave 1: `shell` (KA-01 to KA-07). Wave 2: `hook` (KA-08 to KA-11) and the owner's install tests (KA-12).
- Budget: 950k tokens for units plus about 100k for orchestration: about 1.05M.
- Gate: `.claude/gate` plus `cargo test --workspace --manifest-path app/Cargo.toml` and `cargo clippy` (added at the first merge).
- Approval covers both waves and merges into `feat/kit-app`. It covers no push, no release and no published update file.
- Decisions: ADR-001 kit location, ADR-002 Node sidecar, ADR-003 hook providers.
- Open for later, not in this program: signing certificates (tag and signing decision), removal of the Node hooks.
- 2026-12-16 (owner, relayed from a side chat): Windows and Linux tests go to the next developer. Finish the shell merge, the hook wave and the full gate; include the Linux installers (.AppImage, .deb); write `HANDOVER.md` for the next developer.
