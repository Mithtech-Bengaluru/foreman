# Foreman audit, 2026-12-23 (of 3.5.0)

Three read-only reviews: guard, scripts, rules and instructions. "Repro" = the reviewer ran it in a throwaway folder; "read" = found by reading only.

## Fixed in 3.5.1
- Guard: commands hidden by comments, continued lines, here-docs, `bash -c`, shell keywords, wrapper options and global options; protected site in capitals or behind a wildcard; bench in a container. Tests: `kit/tests/guard-gaps.mjs`.
- `consolidate.mjs finish`: it gated one branch and pushed another, took staged files into the last commit, and deleted every merged remote branch, `release` too.
- Consolidate no longer starts by itself after a program ends. Workers name no Frappe site, so the test site pool is used.

## Open, scripts (most harmful first)
| # | Where | What goes wrong | Fix | Evidence |
|---|---|---|---|---|
| S1 | `sites.mjs` spare, claim | a half-built spare is handed out as ready | set `ready` after the last step; claim needs it | repro |
| S2 | `sites.mjs` delete | a hand-made site with a recorded name, in another bench, can be deleted | record bench and `db_name`; both must match | repro |
| S3 | `sites.mjs` drop | older backup archives of the same name are removed | remove only archives made by this drop | repro |
| S4 | `gate.mjs` stamp | a pass is recorded for uncommitted code, or for a commit made during the run | record only when HEAD is unchanged and the tree is clean | repro |
| S5 | `common.mjs` writeJSON, readJSON | a half-written local config reads as empty; the next writer saves it, and the protected sites are lost | write to a temp file and rename; stop on a parse error | repro |
| S6 | `install.mjs` ensureLocalConfig | drops `skillsExclude`, `shortcut`, `noTokenCap`, `devicePrefix` | start from the existing config | repro |
| S7 | `worker.mjs` worktree path | units with one name in two programs share a worktree | add the program slug to the path | repro |
| S8 | `common.mjs` run | git output is cut at 1 MB, so a changed tree can reuse a pass | larger `maxBuffer`; treat an error as a failure | repro |
| S9 | `approvals.mjs`, `programs.mjs` | an approval can cover a file changed after it was shown | send and compare the hash | repro |
| S10 | `consolidate.mjs` stock | misses a clone's other branches, and clones whose remote is not `origin` | compare every branch tip with the target | repro |
| S11 | `tidy.mjs` | removes a worktree that holds an ignored local database | keep trees with ignored files outside build folders | repro |
| S12 | `programs.mjs` registry | parallel writers lose programs | lock and atomic write | repro |
| S13 | `slot.mjs` | a killed wrapper frees the slot while its command runs | signal the group; release on close | repro |
| S14 | `worker.mjs` start | one unit can start twice | create the running file with `wx` first | read |
| S15 | `install.mjs` settings, uninstall | a settings file that does not parse is overwritten; uninstall deletes the local config without a backup | stop on a parse error; back up first | read |
| S16 | `guard.mjs` deployReady | `gate.mjs --gate true` unlocks a deploy | compare the stamped command with the declared gate, in both guards | repro |
| S17 | `test-changed.mjs` | Windows: paths with spaces split | use `winQuote` | read |
| S18 | `approvals.mjs` | an approval is lost when the file has no last newline | add the newline first | repro |
| S19 | `worker.mjs` park | a parked unit stays refused after its brief is simplified | reset the count when the brief changes | read |
| S20 | `install.mjs --doctor` | says "push access: no" for a remote that is not GitHub | test with `git push --dry-run` | read |

## Open, guard
- Secrets still readable through `docker compose config`, `bench show-config`, `gh auth token`.
- Not asked about: `DROP TABLE`, `TRUNCATE`, a script file that holds dangerous commands, and `cat x | bash`.
- Vendored files can be changed from the shell (`sed -i`, `tee`, redirects).
- The new-dependency question misfires both ways; read-only `ssh … systemctl status` still asks.
- Session start (Node) stops with an error when `.claude/tasks` is a file.
- An unrecorded `.localhost` site can still be dropped unasked (owner decision, see STATUS.md).

## Open, rules and instructions
- Checker, worker and orchestrate say "approved pack"; size L now uses `plan.md`.
- M11 needs `.npmrc`, which the guard refuses to read.
- `patterns/bench-update.md` migrates kept sites that are not dev sites, which F22 blocks; it also writes a `HANDOFF.md`.
- The push is asked for twice: orchestrate and `programs.mjs`.
- F26, E28, the guard and `settings.kit.json` differ on dropping sites. The guide says every drop asks.
- E04 and `pack.md` against U01: one approval or two for a size M screen.
- The `ui` skill description names old approvals. Orchestrate offers `tidy`, which `tidy` forbids. README names E07 for another rule.
