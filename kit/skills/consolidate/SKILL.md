---
name: consolidate
description: Close out all parallel work on one project: finish open sessions, merge every branch, worktree and clone into one branch, delete finished sessions, push. Use when the user writes CONSOLIDATE <project>, "consolidate <project>", "close all sessions for <project>", or "wrap up <project>".
when_to_use: Only when the user asks to consolidate or close out a project. When a program ends, offer it and wait.
---

# Consolidate
Run as `/foreman:consolidate <project>` (a repo folder name or path; none: the current repo). The user's request typed in this session is the yes for the merges, session deletes and push below, and for nothing else. `S` = `node <kit>/scripts/consolidate.mjs --dir <repo>`.

1. Stock: run `S` and show its table: clones, worktrees, sessions, branches, stashes, remotes, version clashes.
2. Pull: update the target from its upstream. Resolve conflicts yourself; ask only when two changes contradict in meaning.
3. Finish: message each open session in the table (`list_sessions`) to finish, commit and report. Commit unsaved work on its own branch; keep it.
4. Merge: take each branch, worktree and clone (`bring in` line) into the target, oldest first. Test after a code merge unless the branch has a fresh gate pass. A branch that fails stays unmerged with its session and worktree. Commit each stash on a branch, or list it.
5. Versions: give each clash the next free version in every version file and the changelog.
6. STATUS.md: add what merged and what is left to Now and Next. Commit it.
7. Sessions: delete each idle session with all its work merged (archive if delete fails). Keep this one, working ones and ones that wait on the user.
8. Push: run `S finish`. It runs the gate, adds the gate line to the last commit, pushes the target to its upstream only, deletes merged remote work branches (`unit/`, `feat/`, `fix/`…), runs tidy. If the gate fails, fix it or stop. Mirrors follow their own sync job.

Never touch another project's work, rewrite published history, or remove anything not listed (instruction files: name `/foreman:tidy`).

Report in 8 lines: target and last commit; merged; left and why; sessions deleted and kept; gate; remotes pushed or not; questions.
