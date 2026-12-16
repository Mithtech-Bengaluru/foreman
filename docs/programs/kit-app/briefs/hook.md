# Brief: hook
- Program: kit-app | Wave: 2 | Owner: session
- Route: feature | Reason: port of the guard hooks to Rust
- Floor: permissions
- Token estimate: 450k

## Goal
Replace the three Node hooks with one fast Rust binary, `foreman-hook`, that decides exactly as the Node hooks do.

## Requirement IDs
- KA-08: `foreman-hook guard | route-guard | session-start`.
- KA-09: same `guard-rules.json`; parity tests on every guard case.
- KA-10: install.mjs provides the command: app binary, cargo build, or Node shim (ADR-003).
- KA-11: start time measured, Rust against Node.

## Owned files
```owns
app/crates/kit-core/**
app/crates/hook/**
app/src-tauri/tauri.conf.json
app/scripts/build.mjs
app/Cargo.toml
kit/hooks/hooks.json
kit/install.mjs
kit/tests/run.mjs
```

## Contracts to read (read-only)
```contracts
docs/programs/kit-app/modules/hook/G1.md
docs/programs/kit-app/adr/ADR-003-hook-binary.md
kit/hooks/guard.mjs
kit/hooks/route-guard.mjs
kit/hooks/session-start.mjs
kit/lib/guard.mjs
kit/lib/site.mjs
kit/hooks/guard-rules.json
```

## Constraints
- The kit is now Foreman 3.0.0 (rename merged): plugin `foreman`, `~/.claude/foreman*`, `FOREMAN_*` env vars. The binary is `foreman-hook`.
- The desktop app is merged: ship the binary with it (Tauri `externalBin` or resources in `app/src-tauri`, coordinate through your final report; do not edit `app/src-tauri/**` beyond the bundle entry).
- Same stdin and stdout contract and exit codes as the Node hooks.
- No rule may become weaker. When Rust and Node differ, Node is right until the owner says otherwise.
- Put the rule logic in `kit-core` (R01: no network). The `hook` crate only reads input and writes output.
- Do not remove the Node hooks; they are the shim target and the parity reference.
- Add no dependency beyond serde, serde_json and regex. Ask for anything else.
- You may add your two crates to the `members` list in `app/Cargo.toml` (granted; you are the only unit running). Change nothing else there.

## Hard rules
- Never bypass a hook or the guard.
- Never delete data, rows or folders. Report what should be deleted.
- Do not revert files or remove worktrees in probes. Use a fresh scratch folder and list leftovers.
- Work only in your own worktree. Run Rust builds inside a heavy slot (P01).

## Done criteria
- Every requirement ID above has code and a test.
- Every guard case in `kit/tests/run.mjs` gives the same decision from Node and from `foreman-hook`.
- install.mjs picks the provider correctly in three sandbox tests.
- A start-time table is in the final report.

## Worker tests
`node kit/scripts/test-changed.mjs`, then `cargo test -p kit-core -p hook` and `cargo clippy -- -D warnings`

## Gate command
`node kit/scripts/gate.mjs`
