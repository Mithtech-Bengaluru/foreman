---
name: consolidate
description: Close out all parallel work on one project. Finishes pending work in every open session, merges every branch and worktree into one branch, deletes the finished sessions, and pushes. Use when the user writes CONSOLIDATE <project>, "consolidate <project>", "close all sessions for <project>", or "wrap up <project>". Also use when the user writes TIDY <project>, to clean up its AI instructions.
when_to_use: The user asks to consolidate or close out a project, or a program with parallel sessions has finished its last wave.
---

# Consolidate

Run it as `/mithtech:consolidate <project>` or by writing `CONSOLIDATE <project>`. For `TIDY <project>`, do only the Tidy section. `<project>` is a repo folder name or path. No name: use the repo of the current folder; if there is none, ask which project.

The user's request to consolidate, typed in this session, is the yes for the merges, the session deletes and the pushes below. It is not a yes for anything else.

## 1. Take stock (read only)
- Repo: `git fetch --all --prune`, then list every local and remote branch, every worktree, every stash, and uncommitted files in each worktree.
- Sessions: list the sessions whose folder is this repo or one of its worktrees (`mcp__ccd_session_mgmt__list_sessions`), with state and branch.
- Target branch: the repo's default branch (`main` unless the repo says otherwise). Everything ends there.
- Show one table: branch or worktree | session | state | ahead/behind target | uncommitted files. Then continue without waiting.

## 2. Pull and resolve
- Update the target branch from its remote. Resolve conflicts yourself.
- Ask the user only when two changes contradict in meaning and neither is clearly newer or right. Ask one question at a time.

## 3. Finish pending work
- For each open session with unfinished work: send it a message to finish, commit and report, or finish the work yourself when the session is idle and the remaining step is clear.
- Collect everything that needs the user's approval or input and bring it up here, one question at a time. Complete the rest without asking.
- Commit uncommitted work in each worktree on its own branch. Never discard it.

## 4. Merge into one branch
- Merge each branch and worktree branch into the target, one at a time, oldest first. After a merge that touched code, run the affected tests; skip them when the branch's last commit has a full-gate pass (`node <kit>/scripts/gate.mjs --status` in its worktree). Fix what breaks before the next merge.
- A branch that fails its tests and cannot be fixed stays unmerged: report it and leave its session and worktree alone.
- After a branch is merged and its tests pass: remove its worktree (`git worktree remove`, no `--force`) and delete the branch (`git branch -d`, never `-D`), locally and on the remotes.
- Stashes: apply each to a branch and commit it, or list it for the user. Never drop one.

## 5. Delete finished sessions
- Delete a session only when all its work is merged into the target and it is idle (`mcp__ccd_session_mgmt__delete_session`; archive when delete is unavailable).
- Never delete the session you are running in, a session that is still working, or one waiting on the user.

## 6. Push
- Run the full gate once on the target branch: `node <kit>/scripts/gate.mjs --reuse` (a fresh pass on this commit counts). Stop and report if it fails.
- Push the target branch to every git remote the repo has (GitHub and the server). Plain push only: never `--force`, `--all` or `--mirror`.
- "Push" means git remotes. It never means a deploy; production deploys keep their own approval.

## Tidy (only when the user writes TIDY; never offer or start it yourself)
- Read the project's AI instruction files: CLAUDE.md, HANDOFF.md, `pending_work/`, decision files and `.claude/` notes.
- Merge live items into one `STATUS.md` (`<kit>/templates/STATUS.md`: Now, Next, Decided; about 30 lines). An L program keeps its `approvals.md`.
- Cut lines that repeat or contradict a kit rule, name a retired rule id, or describe finished work. Keep project facts. Do not cut a safety, secret, production or approval line; list it.
- Show one diff per file. Change nothing without a yes for that file.

## Never
- Never touch a protected site, drop or restore a database, or edit vendored code.
- Never merge or delete work in another project, even when a session mentions it.
- Never rewrite published history.

## Report (at most 8 lines)
Target branch and last commit; branches merged; branches left and why; sessions deleted; sessions left and why; gate result; remotes pushed; open questions.
