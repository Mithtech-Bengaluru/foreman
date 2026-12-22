# Git
- group: git
- skill: none
- purpose: What Claude may push, merge or delete, and where it works.

## E07
Never force-push or push --all/--mirror. Every push, merge, publish, or delete of a remote or unmerged branch needs the user's yes, typed in this session's chat; a relayed yes does not count. A consolidate request covers its merges, deletes and pushes.
- title: Get a yes before work leaves this computer
- why: Once others fetch a push or merge, you cannot take it back. You cannot check a relayed yes.
- check: guard (blocks force-push, --all and --mirror, asks before `gh pr merge` and a remote delete, no check on a plain push); settings deny (force-push only); git ship (never pushes main)

## E32
Work on the repo's main branch. Use worktrees and branches only for parallel work; close them with consolidate. Edit only your own files. In a shared checkout, never stash, reset or switch branch. Pull and read the other side before a push. Delete your merged branches, clean worktrees, build output and scratch sites unasked.
- title: Work on main and leave nothing behind
- why: Leftover worktrees, branches and sessions hide unfinished work; two sessions on one checkout destroy each other's work.
- check: consolidate skill; guard (destructive git)
