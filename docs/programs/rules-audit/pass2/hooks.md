# Pass 2: hooks and guard audit
Scope: `kit/hooks/**`, `kit/lib/guard.mjs`, `kit/settings.kit.json`, `app/crates/kit-core` guard port, script messages. Node and Rust changed together; parity test: 524 cases, 0 differences.

## Verdicts
- `guard.mjs` + `lib/guard.mjs` force-push / `--all` / `--mirror` (E07): OK. Covers `-f`, `+ref`, `--force-with-lease`, `-C`, `sudo`, `sh -c`. Plain pushes stay allowed (owner, 2026-11-18).
- xargs false block (STATUS gap): FIXED. `xargs echo|printf` no longer counts as a nested shell; `xargs git push -f`, `xargs sh -c` still blocked. Test added.
- Secret reads (E10): FIXED a gap. `tac`, `rev`, `paste`, `column`, `fold`, `comm`, `join` now checked like `cat`. Messages say "read or edited" because the guard also blocks Edit/Write of these paths. Tests added.
- Database drop (E28): FIXED a miss. `psql -c "DROP DATABASE x"`, `mysql -e '…'`, `mariadb -e "drop schema"` slipped past because quoted text is ignored; they now ask. Existing ask, no new one. Tests added.
- Messages: rule ids added where a rule exists (protected site, Medusa production migration, DB drop, publish, release: E28 / E07). No hook or guard text names a retired id; test added to keep it so.
- Protected-site deny, bench migrate (F22), vendored (E09), owns.txt, sync-conflict, destructive git/rm asks, deploy gate (E08), deps (E01), new app (E03): OK, no change.
- `settings.kit.json`: allow, ask and deny lists match the guard; no stale ids. No change.
- `route-guard.mjs`: OK; its blocks tell the next step (Route line, raise the session). No rule id exists for it. No change.
- `session-start.mjs`: OK; messages short and actionable. No change.
- `ui-hint.mjs` (E26, Node only): matcher regex works (matcher with `.`/`*` is a JS regex); standalone `additionalContext` on exit 0 is accepted by Claude Code per its hooks docs, but the docs show no example without `permissionDecision`. Not run live here. FIXED: remote-computer tool pattern had `__` where real names have `_` (`mcp__remote-devices__computer_*`), and the matcher lacked it; hint text now states facts instead of imperatives; markers older than 7 days are removed; hooks.json description names it. Tests added.
- Node/Rust parity: guard, route-guard, session-start agree. `ui-hint` is outside `foreman-hook` on purpose (report only, fails open).

## Owner items (not changed: each would add a block or ask)
1. `gh pr merge`, `git push --delete` / `git push origin :branch` (E07 says merge and branch delete need a yes): no check.
2. `pkill` / `kill`: no check (STATUS gap).
3. Database copy (E28 "never copy"): `mysqldump`, `pg_dump` have no ask; restore by `psql < file`, `psql -f`, `mariadb <` is not asked (only `mysql <`).
4. Edit/Write of `.env` and key files is denied, though E10 says "read". Loosening is a secrets decision; either reword E10 ("read or edit") or allow edits.
5. Unreachable by a command guard: `python -c`/`node -e` reading `.env`; `rm -rf` in a nested shell is not checked for safe targets.

## Needed outside my files
- `kit/install.mjs --doctor` has no line for ui-hint (the plugin loads it from hooks.json; the doctor only runs the tests, which now cover it). Optional: one `ok` line.
- E26 text (`kit/rules/13-ui.md`) says "prints this line once per session on the first computer-use or Chrome call"; the hook also covers the remote computer tools.
