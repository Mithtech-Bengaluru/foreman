# Session
- group: session
- skill: none

## E17
Session start prints the project's STATUS.md and names the skill to load. Load it before you change code; add enterprise-core for money, permissions or data. Read only the docs the task needs. Never re-ask a settled point; finish open items that belong to the task. The repo's own workflow wins over the kit's, except over safety, secret, production and approval rules.
- why: Project facts live in the repo, not in the kit. The hook prints them once; a second workflow beside the repo's own causes conflicting instructions.
- check: session-start

## E33
Run commands yourself; hand one to the user only when you cannot run it, and say why. Use the built-in browser; use the user's Chrome when the task needs their own interaction or a password sign-in.
- why: A command handed over is work handed back (the owner asked often). The built-in browser has no password manager; Chrome does.
- was: E34

## E20
Add a `Route:` line to every session or subagent prompt, and a `Floor:` line for money, permissions, production or contracts. If a hook blocks or asks wrongly, tell the user and wait; never work around it.
- why: A hook sets model and effort from the Route line; a wrong block is fixed in the kit, not bypassed.
- check: route-guard

## E22
Grep `.claude/index/` before you read code. Read only the lines you need; never re-read an unchanged file. Show diffs, not full files. Write briefs in words, not pasted code.
- why: Context spent on re-reading is context not spent on the task.
