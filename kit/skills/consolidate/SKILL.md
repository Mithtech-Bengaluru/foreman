---
name: consolidate
description: Close out all parallel work on one project. Finishes pending work in every open session, merges every branch, worktree and other clone into one branch, deletes the finished sessions, and pushes. Use when the user writes CONSOLIDATE <project>, "consolidate <project>", "close all sessions for <project>", or "wrap up <project>".
when_to_use: The user asks to consolidate or close out a project, or a program with parallel sessions has finished its last wave.
---

# Consolidate
Run as `/foreman:consolidate <project>` or `CONSOLIDATE <project>` (a repo folder name or path; none: the current repo, else ask). The user's request, typed in this session, is the yes for the merges, session deletes and the push below, and for nothing else. `S` = `node <kit>/scripts/consolidate.mjs --dir <repo>`.

1. Stock: run `S`. It lists the target branch, this checkout, worktrees, other clones of the repo on this computer, sessions by real path, unmerged branches, stashes, remotes and version clashes. Show its table and continue.
2. Pull: update the target from its upstream. Resolve conflicts yourself; ask only when two changes contradict in meaning and neither is clearly right. One question at a time.
3. Finish: message each open session listed (`list_sessions`; match its folder to the table) to finish, commit and report; finish idle work yourself when the step is clear. Commit uncommitted work on its own branch; never discard it. A clone's uncommitted work stays with its session. Bring every question to the user, one at a time.
4. Merge: each branch, worktree and clone (`bring in` line) into the target, oldest first. Run the affected tests after a merge that touched code, unless the branch has a fresh gate pass. A branch that fails and cannot be fixed stays unmerged, with its session and worktree. Stashes: commit each on a branch, or list it; never drop one.
5. Versions: give every clash `S` reports the next free version, in all version files and the changelog heading.
6. STATUS.md: update Now and Next with what merged and what was left, and commit.
7. Sessions: delete each idle session whose work is all merged (`delete_session`; archive when unavailable). Never this session, a working one, or one waiting on the user.
8. Finish: run `S finish`. It runs the gate, writes the gate line into the last commit, pushes the target to its upstream only, deletes merged branches there and runs `tidy.mjs --merged`. On a failed gate, fix it or stop and report. Mirrors (GitHub copies) follow their sync job. A push is never a deploy.

Never: touch a protected site, drop or restore a database, edit vendored code, merge or delete another project's work, rewrite published history, or remove anything else (instruction files: name `/foreman:tidy`).

Report (at most 8 lines): target and last commit; merged; left and why; sessions deleted and left; gate; remotes pushed and not pushed; open questions.
