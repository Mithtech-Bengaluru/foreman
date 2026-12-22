# Foreman
Purpose: the Foreman, the Claude Code kit (rules, hooks, skills, installer). This repo is the kit's source.

## If the user asks you to install the kit
1. Run `node <this folder>/kit/install.mjs` yourself.
2. Show the user the lines the installer prints under "ONE STEP FOR YOU", and say where they go: Claude app, Settings > Your Claude > Instructions. Tell them to remove older Foreman lines there first.
3. Tell them to restart Claude Code. Check with `node <this folder>/kit/install.mjs --doctor`.

## Gate (must pass before "done")
- `.claude/gate`: `node kit/tests/run.mjs --quiet && node kit/scripts/rules.mjs --check --strict && node kit/scripts/skills.mjs docs --check`

## Where things live
- `kit/rules/*.md` (one group per file) and `kit/lessons/*.md`: the one source of every rule and lesson; format and commands in `kit/rules/README.md`. Use `node kit/scripts/rules.mjs add|move|retire|show`, or edit a file and run `node kit/scripts/rules.mjs`; never edit `RULES.md`, the global template or skill rule blocks by hand.
- Enable the pre-commit check once per clone: `git config core.hooksPath .githooks`.
- `kit/hooks/`, `kit/lib/guard.mjs`, `kit/hooks/guard-rules.json`: the guard. Every guard change needs a test in `kit/tests/run.mjs`.
- `kit/os/`: shell advice and settings, one data file per operating system plus `common.json`. Only `kit/lib/os.mjs` (and its port `app/crates/kit-core/src/os.rs`) picks one.
- `kit/install.mjs`: installer, doctor, uninstall.

## Project hard rules
- One branch, `main`. Remote: Forgejo `mithtech/foreman`. Push only with the owner's yes.
- No machine names, hostnames, customer names or secrets in this repo; they go in `~/.claude/foreman.local.json`. Exception: the clone addresses in `README.md` and `docs/using-the-kit.md`.
- Bump `kit/VERSION` and `kit/.claude-plugin/plugin.json` together, and add a CHANGELOG entry.
