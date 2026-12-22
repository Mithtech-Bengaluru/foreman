---
name: tidy
description: Clean up one project - leftover branches and worktrees, AI instructions, unused packages, build folders, duplicate lessons.
disable-model-invocation: true
---

# tidy

The user starts this with `/foreman:tidy [area] [project]`. Never offer it or start it yourself; the own-work clean-up of rule E32 needs no start. No project: use the repo of the current folder. No area: run all of them.

1. Run `node <kit>/scripts/tidy.mjs [work|rules|deps|disk|lessons|kit] [--dir <repo>]`. It only reads, and it prints findings.
2. Check each finding before you propose a change. A finding is a hint, not proof.
3. Show one list per area: what, why, what you would do. Ask for a yes per area; for instruction files, show one diff per file and ask per file.
4. Do only what the user approved. Run the script again and report what remains.

## Areas
- **work**: `node <kit>/scripts/tidy.mjs --json [--dir <repo>]` lists what may go. After the yes, send the approved ids to `tidy.mjs --pick` on standard input. The script removes only merged branches, clean worktrees, ignored build folders and old kit copies, never with force. Stashes and unmerged work stay: list them. Open sessions or unmerged work: suggest `/foreman:consolidate`. The owner can do the same in Foreman, Clean up.
- **rules**: first suggest the built-in `/doctor prompt-audit` for outdated and conflicting instructions. Then:
  - Merge live items from HANDOFF.md, `pending_work/` and decision files into one `STATUS.md` (`<kit>/templates/STATUS.md`, about 30 lines). An L program keeps its `approvals.md`.
  - Cut lines that repeat or contradict a kit rule, name a retired id, or describe finished work. Keep project facts.
  - Never cut a safety, secret, production or approval line; list it for the user.
- **deps**: unused packages (Knip in JS repos), plus known security holes (`osv-scanner scan source -r .`). Offer plain `knip` for unused files and exports. Check scripts, config files and plugins before you propose a removal.
- **disk**: rebuildable folders by size; old Rust builds with `cargo sweep --time 30`. Skip a folder that a running process uses.
- **lessons**: finds lessons that wait to be sent and near-duplicate lessons in the kit repo.
- **kit**: old kit copies and plugin versions. Only `tidy.mjs --apply kit` removes them, one y/n each.

For slow or costly sessions, point the user to the built-in `/context` and `/usage`. For code cleanup, point to `/simplify`.
