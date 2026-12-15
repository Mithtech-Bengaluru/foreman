---
name: tidy
description: Clean up one project - leftover branches and worktrees, AI instructions, unused packages, build folders, duplicate lessons.
disable-model-invocation: true
---

# tidy

The user starts this with `/mithtech:tidy [area] [project]`. Never offer it or start it yourself. No project: use the repo of the current folder. No area: run all of them.

1. Run `node <kit>/scripts/tidy.mjs [work|rules|deps|disk|lessons] [--dir <repo>]`. It only reads, and it prints findings.
2. Check each finding before you propose a change. A finding is a hint, not proof.
3. Show one list per area: what, why, what you would do. Ask for a yes per area; for instruction files, show one diff per file and ask per file.
4. Do only what was approved, then run the script again and report what is left.

## Areas
- **work**: merged branches (`git branch -d`, never `-D`), worktrees (`git worktree remove`, no `--force`), stashes (apply to a branch or list; never drop). Open sessions or unmerged work: suggest `/mithtech:consolidate`.
- **rules**: first suggest the built-in `/doctor prompt-audit` for outdated and conflicting instructions. Then:
  - Merge live items from HANDOFF.md, `pending_work/` and decision files into one `STATUS.md` (`<kit>/templates/STATUS.md`, about 30 lines). An L program keeps its `approvals.md`.
  - Cut lines that repeat or contradict a kit rule, name a retired id, or describe finished work. Keep project facts.
  - Never cut a safety, secret, production or approval line; list it for the user.
- **deps**: packages that no tracked file names, plus known security holes (`osv-scanner scan source -r .`). For a JS repo, offer Knip for unused files and exports (`knip`). Check scripts, config files and plugins before you propose a removal.
- **disk**: rebuildable folders by size; old Rust builds with `cargo sweep --time 30`. Skip a folder that a running process uses.
- **lessons**: lessons waiting to be sent, and near-duplicates in the kit repo.

For slow or costly sessions, point the user to the built-in `/context` and `/usage`. For code cleanup, point to `/simplify`.
