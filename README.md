# Foreman

Mithtech's Claude Code development kit: one orchestrator session that plans with approval gates and runs worker sessions, reuse-first and single-source-of-truth rules for Frappe, Medusa, Next.js, Rust and other stacks, model and effort routing for low token use, and guardrail hooks.

## Install (every computer)
macOS, Linux, or Git Bash on Windows (`<clone>` is the folder you clone into, for example a folder named foreman in your home folder):
```
git clone https://git.po5.in/mithtech/foreman.git <clone>
node <clone>/kit/install.mjs
```
Windows PowerShell (it does not expand `~` for git or node):
```powershell
git clone https://git.po5.in/mithtech/foreman.git "$HOME\foreman"
node "$HOME\foreman\kit\install.mjs"
```
Without Forgejo access, clone the private GitHub copy `https://github.com/suparikoli/foreman` instead.
Then restart Claude Code. Requirements: Node 20+, git, the `claude` CLI (log it in once with `claude auth login`), and git access to the repo. Without the `claude` CLI (for example only the desktop app), the installer registers the plugin in `~/.claude/settings.json` and Claude Code installs it at the next start. On Windows, `secrets.mjs` needs symlinks: turn on Developer Mode (Settings > System > For developers). There is no npm package.
Check the install with `node <clone>/kit/install.mjs --doctor`. Remove it with `--uninstall`: it removes the plugin, the kit's permission rules and the kit block, and restores no older settings file.

The installer adds the `foreman` plugin (skills, agents, hooks) from your local clone, merges permission rules into `~/.claude/settings.json` and writes the kit block in `~/.claude/CLAUDE.md`. It reports rules and memories that contradict the kit (log `~/.claude/foreman-conflicts.log`) and changes none of them. It also removes what older kits left behind: the live sync job and its files, and a marketplace entry that points at another clone. Machine settings live in `~/.claude/foreman.local.json` (never committed).

### Account instructions (Settings > Your Claude > Instructions)
The kit cannot read or edit this page. The installer (at the end of every run), the Foreman setup screen and Foreman's Instructions list ("Your personal instructions") show where the page is on this computer's system and the exact two lines. On macOS: Claude menu > Settings (Cmd+,). On Windows: Settings (Ctrl+,), and the kit path is written in full. On Linux: claude.ai in a browser. The macOS lines:
```
Follow the Foreman rules in ~/.claude/CLAUDE.md (installed from mithtech/foreman).
If they are missing, ask me to run: node <clone>/kit/install.mjs
```
Remove any older Mithtech kit or Foreman lines there first. The page is shared by all your computers: when a computer keeps the kit in another folder, add one "ask me to run" line per computer.

### When a Claude session is asked to install the kit
Run `node <this folder>/kit/install.mjs` yourself. Then show the user the lines the installer printed, say where to paste them (Settings > Your Claude > Instructions), and tell them to restart Claude Code.

Replacing an older kit: `node <clone>/kit/scripts/clean-install.mjs` shows what it would remove and install; `--apply` does it (macOS, Linux, Windows).

Version 3.0.0 renamed the Mithtech kit to Foreman; 3.0.3 renamed the repo and folder to `foreman`. An install or update moves an old setup by itself and keeps the originals in `~/.claude/foreman-old`. For project `CLAUDE.md` blocks, run `node <clone>/kit/install.mjs --update-projects`.

## Use
Full guide: [docs/using-the-kit.md](docs/using-the-kit.md).
- Any task: just ask. Claude sizes it (S/M/L), checks reuse first and follows the gates.
- Large or parallel work: write `ORCHESTRATE <request>`. Review gates on one page: `node <kit>/review.mjs <slug>`.
- Frappe docs: `node <kit>/scripts/frappe-docs.mjs search <term>` lists same-name apps on the bench and matching docs pages; `get <url>` prints one page (rule F27).
- Many programs at once: one director session starts a coordinator per program and registers it with `node <kit>/scripts/programs.mjs register`; `programs.mjs pending` lists every program's waiting approvals. Heavy jobs queue on machine-wide slots: `node <kit>/scripts/slot.mjs run -- <command>` (`heavySlots`, default 2); new units stop below `minFreeGB` (default 30) and at machine health hold or pause (`node <kit>/scripts/health.mjs`; thresholds in `health` in the local config: `holdFreePct` 20, `pauseFreePct` 10, `resumeFreePct` 30, `swapHoldMB` 0, `swapGrowMB` 64, `maxLoadPerCore` 2). At most 3 parallel workers by default (`maxParallel`; 0 means no cap).
- Close out parallel work: write `CONSOLIDATE <project>`. It merges every branch, worktree and other clone into `main`, removes them, deletes finished sessions and pushes.
- Deploys: run `node <kit>/scripts/gate.mjs` in the project. A deploy then runs without a prompt when the project's SSH key is in its folder (rule E08).
- Checks without tokens: `node <kit>/dupcheck.mjs` (duplicate fields/DocTypes/models), `node <kit>/driftcheck.mjs <site>` (site-only Frappe customisations), `node <kit>/index.mjs` (reuse index).

## Updates and contributions
- Updates never install themselves. Once a day a SessionStart hook checks for a newer release tag and tells you. Install it with `node <kit>/scripts/update.mjs --apply`; it shows the changes first and refuses unsigned tags. Go back with `node <kit>/install.mjs --rollback`. A plain `git pull` plus `node kit/install.mjs` also works.
- The repo has one working branch, `main`. Lessons and catalogue entries are saved on this computer by `node <kit>/scripts/contribute.mjs ...` and sent to the `inbox` branch only with `contribute.mjs flush`.
- Maintainer only: `node kit/maintain.mjs` merges the `inbox` branch, validates the entries, shows a summary, accepts nothing without a yes, then releases.
- Skills have their own daily sync (see Skills below).

## Skills
`kit/registry/skills.json` on main is the one master list of third-party Claude skills. Every computer installs what is missing and uninstalls what master dropped (daily SessionStart sync and every `install.mjs` run). `SKILLS.md` lists every skill, where it comes from (pinned commit) and how to use it; it is generated, never edited.
```
node kit/scripts/skills.mjs list                    # master vs this computer
node kit/scripts/skills.mjs add <owner/repo> --use "how to use it"   # install here, add to master
node kit/scripts/skills.mjs remove <skill-or-source> # delete from master: all computers uninstall it
node kit/scripts/skills.mjs sync [--dry-run] [--force]
```
This computer's own record is `~/.claude/foreman-skills.local.json`. Skills the kit did not install are never touched; existing ones are adopted. Removed skills go to `~/.claude/skills/.trash`. Opt a computer out of a skill with `skillsExclude` in `~/.claude/foreman.local.json`. Sync only copies files from the pinned commit and runs no third-party script. Anyone who can push to main can add a source, so review `git log -- kit/registry` and read a new skill before you trust it.

## Where an instruction goes
Give each instruction one home. Take the first that fits. Keep rules out of auto memory.

| Home | Use it for |
|---|---|
| Delete | A repeat, outdated, or already Claude's default |
| Built-in feature | Claude Code has a command for it |
| Permission (`kit/settings.kit.json`) | A simple deny or ask on a command or file |
| Hook or guard | A block that needs logic |
| Gate, test, linter, git hook | Something code can check |
| Config or script message | A value; a fix to show when something fails |
| Agent file, template, pattern | One role; every brief or pack; a job repeated the same way |
| User-only command | Steps the user starts (`disable-model-invocation: true`) |
| Path rule, subfolder or project `CLAUDE.md` | Certain files, one app, one repo |
| Stack skill, `reference.md` | One stack; its rare details |
| `STATUS.md` | True only for now |
| Global rule | Only what is left |

Built-in commands to use instead of a kit tool: `/doctor prompt-audit` (instruction files), `/simplify` (code cleanup), `/code-review` (bugs), `/context` and `/usage` (token use).

## Layout
- `kit/`: the plugin (`skills/`, `agents/`, `hooks/`, `registry/`), `install.mjs`, `maintain.mjs`, `review.mjs`, `dupcheck.mjs`, `driftcheck.mjs`, `index.mjs`, `routing.json`, `rules/` and `lessons/` (the one home of every rule and lesson; source of `RULES.md`, the global CLAUDE.md template and the skill rule blocks), `templates/`, `patterns/`, `tests/`.
- `catalog/`: Mithtech apps and plugins (G0 searches it). `docs/naming-audit.md`: naming report.
- `RULES.md`: the rules for people, generated from `kit/rules/`; other files cite rule ids. `SKILLS.md`: the skill list and how to use each skill, generated from `kit/registry/skills.json`.
- `docs/using-the-kit.md`: the usage guide. `STATUS.md`: current state, open items and settled points.

## Hosting
The kit lives on Forgejo (`git.po5.in`). Use no paid host features (rule E07). Kit tests: `node kit/tests/run.mjs`.

## Security
The kit's code runs on every developer's machine. `main` gets finished work through `git ship` or consolidate (rules E07 and E32). No force-push and no deletion of `main` (repository ruleset). Any org member with write access can push or merge, so read every diff you pull; only maintainers create release tags; the updater refuses tags whose commit is not on main. No hostnames, IPs, customer names, registry URLs or secrets in this repo: those go in each machine's local config. The clone addresses in this README and the guide are the one exception.
