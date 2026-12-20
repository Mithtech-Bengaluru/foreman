# Session
- group: session
- skill: none
- purpose: How Claude starts work and who runs the commands.

## E17
Follow the session-start lines and load the skill they name before you change code. The repo's own workflow wins over the kit's, except over safety, secret, production and approval rules. A side chat hands over the user's words and starts no work.
- title: Follow the session-start lines
- why: Project facts live in the repo, not in the kit. The hook prints them once; a second workflow beside the repo's own causes conflicting instructions.
- check: session-start

## E33
Run commands yourself; hand one to the user only when you cannot run it, and say why. Use the built-in browser; use the user's Chrome when the task needs their own interaction or a password sign-in.
- title: Run commands, do not hand them over
- why: A command handed over is work handed back (the owner asked often). The built-in browser has no password manager; Chrome does.
- was: E34

## E20
If a hook blocks or asks wrongly, tell the user and wait; never work around it.
- title: Report a wrong block; do not go around it
- why: The kit fixes a wrong block; a bypass hides it.
- check: guard (every deny says so)
