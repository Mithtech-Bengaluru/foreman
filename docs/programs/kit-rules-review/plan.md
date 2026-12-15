# Kit rules review: working plan
Saved 2026-12-15 from the owner's chat session. Base: kit 2.2.7. Ships as 2.3.0.

## State
- Done (commit afb9e74, not pushed): Markdown rule and lesson sources, `rules.mjs add|move|retire|show`, `--strict`, pre-commit hook.
- Not done: no rule has new text or a new id yet.

## Decided by the owner
- Two-phase work: format first (done), then fix the rule files.
- Keep the limit of 20 global rules.
- One `STATUS.md` per repo (Now / Next / Decided, about 30 lines) replaces HANDOFF.md, `pending_work/`, and the decisions and approvals files. The approvals.md of an L program stays.
- Keep session start simple. Reduce instruction text. Clean up leftover work and AI instructions.
- No push or publish without the owner's yes typed in the session's own chat. Do not weaken a safety, secret, production or approval rule.

## Proposed, not yet approved
Everything below is a proposal. The owner asked for improvements to the session file three times and never approved a version.

### Global layout (20 rules)
| File | Rules | From |
|---|---|---|
| ss session | SS01-SS04 | E17, E33+E34, E20, E22 |
| ru reuse | RU01-RU03 | E01, E03, E09 |
| sz sizing | SZ01 | E04, "recipe match is S" from E17 |
| ui | UI01, UI02 | E14, E25 + one version, no copies |
| bp build | BP01-BP03 | E32, R5, tidy rule |
| tg testing | TG01, TG02 | E06 + gate part of E07 + slow checks, E26 |
| rl release | RL01, RL02 | E07 + R4, deploy part of E08 |
| ds data | DS01, DS02 | data part of E08 + E28, E10 + E35 |
| cm communication | CM01 | C02 + "show diffs" from E22 |

### Latest draft of the session file
- SS01 (was E17): Load the stack skill that the session-start hook names before you change code. Add enterprise-core for money, permissions or data. Read only the docs the task needs. The repo's workflow wins over the kit's, except over safety, secret, production and approval rules.
- SS02 (was E33, E34): Run commands yourself; hand one to the user only when you cannot, and say why. Use the user's Chrome for a password sign-in.
- SS03 (was E20): Add a `Route:` line to every session or subagent prompt, and a `Floor:` line for money, permissions, production or contracts. If a hook blocks or asks wrongly, tell the user and wait; never work around it.
- SS04 (was E22): Grep the project index (`.claude/index/`) before you read code, when it exists. Read only the lines you need; never re-read an unchanged file.
- Needs: session-start prints STATUS.md and the skill to load. Check first that Claude Code and the Offload hook really cover the text this drops.

### Tidy
- session-start reports clutter in one line and does not act: merged branches, leftover worktrees, stashes, long STATUS.md or CLAUDE.md, lines that repeat or contradict a kit rule, old rule ids.
- A tidy pass for AI instructions shows a diff per file and changes nothing without a yes. Open: extend the consolidate skill (recommended) or add a tidy skill.
- BP03: When the hook reports clutter, offer TIDY before new work. End every task with no leftover branch, worktree, stash, temp file or finished session of your own.

### Orchestrate file (PO)
- P01-P15 move to PO ids. These unnumbered rules get ids: L approval only through review.mjs; no session before "Start wave N?"; routing on every session; a worker never talks to the user; owned files only; token cap 150%; only the orchestrator tests on a shared bench; ask before cleanup once per wave; checker runs the full suite before PASS.
- Owner's new rules from the framith-unify program:
  - R1: a rename covers every app that uses the old name. One lead runs it; each other app makes its own change. It finishes before feature work starts.
  - R2: finish the apps a target app depends on first, only as far as it needs. Pause everything else.
  - R3: at program start, send TonalDepth a table of every part needed, so it flags missing parts early.
  - R4 (global, RL01): a push, merge or publish needs the owner's yes typed in that session's own chat. Record a relayed yes "as reported". Reading used here: a relayed yes does not authorize.
  - R5 (global, BP02): parallel by default. One session per unit, each in its own worktree, side by side when files do not overlap, within slots, locks and the health check.
  - R6: merge or park any unit that overlaps the renamed files before the rename, then rebuild it under the new name.
  - R7: a side chat answers questions and hands over the owner's words, quoted. It starts no work itself.
- Test-run cuts (relayed by the side chat "btw: Build process optimization", not confirmed by the owner here):
  - A worker runs only the tests for its changed files, plus lint and types.
  - The checker runs the full suite once per unit.
  - After a merge run the affected tests; run one full gate per batch.
  - Consolidate skips a branch with a full-gate pass and no new commits; one final gate stays before push.
  - Slow checks (STE, TonalDepth, docs) run at the batch gate and before push only.

### Stack ids
- Frappe FR, Medusa MD, Next.js JS, Rust RS, other OT, enterprise EN, creative CR. Old ids go to `was`. R (Rust) clashes with requirement ids; E36 is a creative rule with a global prefix.

## Known problems
- Stale check labels: E10 "livesync", E25 "tonaldepth check". After the fix, add `--strict` to `.claude/gate`.
- Conflicts: P07 and R5 (parallel) against R2 (pause the rest); E32 (main) against F25 and `feat/<slug>`; E06 against P09 on gate count; F26 against P04 on dev sites; E14 against gates.md G2; E26 against tests in the browser pane; E07's consolidate yes against R4.
- Duplicates: worker.md, checker.md, brief.md, orchestrate sections 4-6 and the consolidate Never list repeat P01, P06, P09, P10, E06, E07, E09, E22 and E28. E36 repeats V02.
- Guards the rule text does not name: kubectl, helm and docker writes, `offload down`, releases, remote database commands.
- `rules.mjs` limits: 20 global rules, RULES.md 150 lines. The PO file may pass the second one.
- `rules.mjs add` saves the file before the limit check, so a refused add leaves the source changed.
- `inbox/` holds 9 unsorted entries.
- This Mac's installed kit and `~/.claude/CLAUDE.md` are 1.6.6.

## Where old ids are cited
`git grep -nE '\b[ECPFMNRBOV][0-9]{2}\b' -- kit README.md ClaudeSetup.md`: guard.mjs, guard-rules.json, git.mjs, health.mjs, install.mjs, conflicts.json, registry/skills.json, most scripts, agents, skills, templates and tests.

## Outside this repo (separate yes)
- Push to Forgejo, and the `github-suparikoli` copy if wanted. Reinstall on this Mac and the Air.
- `/Volumes/Extreme/Coding/CLAUDE.md`: cut its TonalDepth and branch sections to pointers.
- Merge each repo's HANDOFF.md and `pending_work/` into STATUS.md.
