# Session start
- group: session
- skill: none

## E17
At session start read the project CLAUDE.md, then HANDOFF.md, then the project's decisions and approvals files and `pending_work/`, then only the docs the task needs. Never re-ask a settled point; finish pending work that belongs to the task. Load the stack skill before changing code; add enterprise-core for money, permissions or data. The repo's own workflow wins over the kit's. A task matching a recipe in `<kit>/patterns/` is size S.
- why: Project facts live in the repo, not in the kit; a second workflow beside the repo's own causes conflicting instructions.

## E33
Run commands yourself. Hand a command to the user only when you cannot run it, and say why.
- why: The owner asked for this repeatedly; a command handed over is work handed back.

## E34
Use the built-in browser by default. Use the user's real Chrome (Claude in Chrome) when the task needs the user's own interaction or a sign-in with a password: only Chrome has their password manager.
- why: The built-in browser has no password manager; the owner signs in only in Chrome.
