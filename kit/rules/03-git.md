# Git
- group: git
- skill: none

## E07
Never force-push or push --all/--mirror. Every push, merge, publish or branch delete needs the user's yes, typed in this session's chat. Record a relayed yes "as reported"; it does not count. A request to consolidate is the yes for its own merges, deletes and pushes. Run the gate before every push to main and put the result in the PR body or commit; `git ship` does both. Use no paid host features (Actions, required checks, Codespaces, Copilot).
- why: A push or merge cannot be taken back once others have fetched it. A relayed yes cannot be checked.
- check: guard; settings deny (force-push only); git ship

## E32
Work on the repo's main branch; parallel work may use worktrees and branches. End it with `/mithtech:consolidate`. Leave no branch, worktree, stash, temp file or finished session of your own. Another session's work is not yours: edit only your files; never stash, reset or switch branch in a shared checkout; pull and read the other side before a push. A side chat answers questions and hands over the user's words, quoted; it starts no work.
- why: Leftover worktrees, branches and sessions hide unfinished work; two sessions on one checkout destroy each other's work.
- check: consolidate skill; guard (destructive git)
