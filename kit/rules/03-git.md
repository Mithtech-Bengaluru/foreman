# Git
- group: git
- skill: none

## E07
Never force-push or push --all/--mirror. Every push, merge, publish or branch delete needs the user's yes, typed in this session's chat; a relayed yes does not count. A request to consolidate is the yes for its own merges, deletes and pushes.
- why: A push or merge cannot be taken back once others have fetched it. A relayed yes cannot be checked.
- check: guard; settings deny (force-push only); git ship

## E32
Work on the repo's main branch. Use worktrees and branches only for parallel work; close them with consolidate. Edit only your own files. In a shared checkout, never stash, reset or switch branch. Pull and read the other side before a push. Leave nothing of your own behind.
- why: Leftover worktrees, branches and sessions hide unfinished work; two sessions on one checkout destroy each other's work.
- check: consolidate skill; guard (destructive git)
