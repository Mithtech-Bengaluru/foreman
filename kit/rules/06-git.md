# Git and branches
- group: git
- skill: none

## E07
Never force-push or push --all/--mirror. Never push, merge, publish or delete a branch without the user's yes; a request to consolidate is that yes for its own merges and pushes. Run the gate before every push to main and put the result in the PR body; `git ship` does both for a feature branch. Use no paid host features (Actions, required checks, Codespaces, Copilot).
- why: A push or merge cannot be taken back once others have fetched it.
- check: guard; settings deny; git ship

## E32
Work on the repo's main branch. Parallel work may use worktrees and branches. End every program or parallel task with consolidate (`/mithtech:consolidate`): one branch, worktrees removed, finished sessions deleted (not archived), no work lost. Work another session owns is not yours to touch: edit only your files; never stash, reset or switch branch in a shared checkout; pull and read the other side before any push.
- why: Leftover worktrees, branches and sessions hide unfinished work; two sessions on one checkout destroy each other's work.
- check: consolidate skill; guard (destructive git)
