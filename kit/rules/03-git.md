# Git
- group: git
- skill: none

## E07
Never force-push or push --all/--mirror. Every push, merge, publish or branch delete needs the user's yes, typed in this session's chat; a relayed yes does not count. A request to consolidate is the yes for its own merges, deletes and pushes. Run the gate before every push to main and record the result in the PR or commit. Use no paid host features (Actions, required checks, Codespaces, Copilot).
- why: A push or merge cannot be taken back once others have fetched it. A relayed yes cannot be checked.
- check: guard; settings deny (force-push only); git ship

## E32
Work on the repo's main branch; use worktrees and branches only for parallel work, and close it with consolidate. Edit only your files; never stash, reset or switch branch in a shared checkout; pull and read the other side before a push. Leave nothing of your own behind. A side chat hands over the user's words and starts no work.
- why: Leftover worktrees, branches and sessions hide unfinished work; two sessions on one checkout destroy each other's work.
- check: consolidate skill; guard (destructive git)
