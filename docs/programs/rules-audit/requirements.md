# rules-audit: requirements

Source: owner prompt 2026-12-20, plan v2 approved in chat. Findings: `findings/A.md`, `B.md`, `C.md`, `baseline.md`.

| ID | Requirement | Module |
|---|---|---|
| RA-01 | Apply every core rule verdict in `findings/A.md` (rules E01 to E37, C02) | core |
| RA-02 | Fix guard over-blocks: git checkout, worktree remove --force, rm -r with variables | core |
| RA-03 | Fix route guard `callerOf()`: see a `set_session_effort` / `set_session_model` call in the same turn | core |
| RA-04 | Move the real host name in `guard-rules.json` `protectedSites` to the local config | core |
| RA-05 | E20: make every guard `ask` carry "tell the user and wait", with a test | core |
| RA-06 | Fix stale names: `docs/using-the-kit.md`, `README.md`, the coding folder CLAUDE.md line 13 | core |
| RA-07 | Apply every stack rule verdict in `findings/B.md` (F, M, N, R, O, B rules) | stacks |
| RA-08 | Merge, move and retire lessons per `findings/B.md` sections 3 and 4; replace project names in `source:` with stack labels | stacks |
| RA-09 | Trim `frappe-dev` (about 860 to 710 words); fix the medusa skill (v2 check, `plugin:db:generate`) | stacks |
| RA-10 | Eight report-only checks (`findings/B.md` section 5, `findings/C.md` V02, E25, E26); add `check-changed.mjs` to the enforcer list | stacks |
| RA-11 | Apply every workflow rule verdict in `findings/C.md` (U01, E25, E26, P, E36, V rules) | workflow |
| RA-12 | Cut orchestrate SKILL.md from 1,879 to about 1,050 words (P rules to `reference.md`) | workflow |
| RA-13 | One `ui` skill line: E25 wins over outside design skills | workflow |
| RA-14 | `kit/scripts/consolidate.mjs` prints the take-stock table; covers second clones, other and symlinked folders, upstream-only push, version clashes, STATUS and gate result | consolidate |
| RA-15 | Shorter consolidate skill that runs the script | consolidate |
| RA-16 | Token report: words loaded per session before and after | all |
