# mithtech-kit: status

## Now
- 2.4.0 (second cut of the global rules) is on `main`, gate green. Forgejo has 2.3.0. Neither is installed on any computer yet.

## Next
- Owner: choose from the open suggestions at the end of `docs/programs/kit-rules-review/second-cut.md` (per-rule table in `sorting.md`).
- Owner: approve step 1 and 2 of the developer tools: `docs/programs/dev-tools/plan.md`.
- Owner: start the TonalDepth screen generator in the `tonaldepth` repo: `docs/programs/tonaldepth-screen-generator/prompt.md`.
- Owner: push `main` to the private GitHub copy if wanted; reinstall on both Macs (the Air runs 1.6.6).
- Owner: 2.x releases have no tags and the kit has no signing key, so `update.mjs --apply` refuses and `--rollback` goes to 1.6.6. Tag and sign, or cut the updater.
- Other repos: merge HANDOFF.md and `pending_work/` into STATUS.md; cut the TonalDepth and branch sections of the coding root CLAUDE.md to pointers. Needs a yes per repo.
- Guard: command text that mentions a forbidden push next to words like "parallel" is blocked by mistake; `(a|env)` in a search pattern is read as an environment dump.
- Guard: a package file edit plus a plain install passes the new-dependency ask. `pkill`, `gh pr merge`, a plain push and a local `mysqldump` get no check.
- `health.mjs` reports hold on any swap use (`swapHoldMB` 0); probably too strict for macOS.
- `git ship` trusts a stale local `origin/HEAD`.
- Not verified live: route guard's `updatedInput` fill, `worker.mjs` on Windows, a real pause across coordinators.

## Decided
- 2026-11-18: the guard does not block or ask on plain pushes to main. The rule text needs the yes.
- 2026-12-08: Forgejo is the main remote; the public GitHub mirror stays untouched. No npm package without a yes.
- 2026-12-14: voice stays on VoiceStudio; no MiniMax speech.
- 2026-12-15: at most 20 global rules; STATUS.md replaces handoff files; rule ids stay when a text changes. Cleanup never runs or is offered by itself (`/mithtech:tidy` is user-only).
