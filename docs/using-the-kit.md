# Using Foreman

This guide covers Foreman 3.0. It is for anyone who builds with Claude Code at Mithtech.
In the commands, `<kit>` is the `kit` folder inside your clone, for example `<clone>/kit`; `<clone>` is the folder you cloned the kit into.

## 1. What the kit does
- Claude follows the same rules in every project: reuse first, ask before risky steps, test before "done".
- Hooks block or question dangerous commands, whatever the permission mode.
- Each kind of work runs on a suitable model and effort, so you do not pick them.
- Large work is split into approved parts and built by parallel sessions.

You mostly just ask for what you want. The sections below say what to expect and what to type.

## 2. Install
You need Node 20 or later, git, and access to the kit repo. The `claude` command line is optional for the desktop app, but headless workers need it.

macOS or Linux:

```bash
git clone https://git.po5.in/mithtech/foreman.git <clone>
```

```bash
node <clone>/kit/install.mjs
```

Windows PowerShell:

```powershell
git clone https://git.po5.in/mithtech/foreman.git "$HOME\foreman"
node "$HOME\foreman\kit\install.mjs"
```

Then:

1. Copy the lines under "ONE STEP FOR YOU" into the Claude app: Settings > Your Claude > Instructions.
2. Restart Claude Code.
3. Check the result:

```bash
node <clone>/kit/install.mjs --doctor
```

**Replace an old kit.** This script removes what an older kit (Mithtech kit or Foreman) left and installs the current one. It needs git and Node 20 or later. It keeps your own rules, memories and settings.

```bash
node <clone>/kit/scripts/clean-install.mjs
```

That only shows what would change. To do it, close Claude Code, then run:

```bash
node <clone>/kit/scripts/clean-install.mjs --apply
```

A new session in a repo should start with a line like `project: <name> | stack: <stack> | branch: main | skill: foreman:<skill>`. The project's `STATUS.md` follows it.

## 3. Everyday work
Describe the task. Claude sizes it and says what it needs from you.

| Size | Example | What you see |
|---|---|---|
| S | Bug fix, one field, a known recipe | A reuse check, then the change. Claude does not wait for a confirmation |
| M | One feature | One short plan to approve, with every point of your request |
| L | A module, app or program | The orchestrate flow (section 4) |

- **List of points:** for M, every point is in the plan you approve. For L, Claude lists them and asks first. For a small task, it lists them and starts.
- **Screens:** for M and L, you approve the wireframe only. Claude handles the look, accessibility and mobile with TonalDepth.
- **Reuse:** if something similar exists, Claude stops and tells you where it is.
- **Recipes:** common small jobs have steps in `<kit>/patterns/`, such as a new setting, a report or a webhook.

Example requests:
- "Add a GST number field to the supplier form."
- "The invoice total is wrong when a discount is applied. Find the cause and fix it."
- "Plan a service-contract module before you build anything."

**Foreman.** This opens the kit in your browser: the work in every project, every instruction, which AI model and helper Claude uses for what, suggestions for faster work, scripts, tools and cleanup. It runs on your computer only.

To start it, double-click **Foreman** on the Desktop (macOS: `Foreman.command`, Windows: `Foreman.cmd`) or in the app menu (Linux). The installer puts it there. A window opens with Foreman's address; closing that window stops Foreman. A second double-click opens the running Foreman again. In a terminal:

```bash
node <clone>/kit/foreman.mjs
```

## 4. Large work
Write `ORCHESTRATE <request>`.

1. Claude lists what you asked for, and you confirm the list.
2. It writes one plan without stopping. It adds a wireframe for new or changed screens, and an architecture note for new data or a shared contract.
3. You approve everything once, on the review page, not in chat. Claude starts the page and gives you the link. To start it yourself, run this in the project folder:

```bash
node <clone>/kit/review.mjs <slug>
```

4. Claude builds it, mostly in one session. It starts other sessions only for large, separate parts: at most 3 at once, in at most 2 waves.
5. Each part gets the tests for its own files. Everything together gets one full gate at the end.
6. Claude asks before it pushes to main.

To continue later, write `ORCHESTRATE resume <slug>`. The program's files are in `docs/programs/<slug>/`.

**Several programs at once:** run each in its own session. With three or more, ask one session to act as the director. Type each push approval in the program's own session, because a relayed yes does not count. To see what waits for you across programs:

```bash
node <clone>/kit/scripts/programs.mjs pending
```

To see the one next step of a program (it changes nothing):

```bash
node <clone>/kit/scripts/programs.mjs next <slug>
```

## 5. Close out parallel work
Write `CONSOLIDATE <project>`. Claude finishes open work, merges every branch, worktree and other clone of the project on this computer into one, runs the gate, removes worktrees, deletes finished sessions and pushes to the upstream only (GitHub copies follow their sync job). `node <kit>/scripts/consolidate.mjs` shows the same table without changing anything.

Your request is the yes for those merges, deletes and pushes. It is not a yes for a deploy. The last step is a script that removes merged branches and their worktrees. It keeps anything unsaved, unmerged or in use.

**Tidy a project:** type `/foreman:tidy`. Add an area to limit it: `work` (branches, worktrees), `rules` (AI instructions, old handoff files), `deps`, `disk` or `lessons`. A script looks for leftovers, then Claude asks before each change. Claude never starts this by itself.

**Tidy without Claude.** This uses no tokens. Run it in a terminal, in the project folder. It asks before each step and removes only merged branches, clean worktrees, build folders, old Rust builds and old kit copies:

```bash
node <clone>/kit/scripts/tidy.mjs --apply
```

Without `--apply` it only lists what it finds, including unused packages and repeated instructions.

## 6. Set up a project
Ask Claude: "Set up this repo for Foreman." It needs these files:

| File | Purpose |
|---|---|
| `CLAUDE.md` | Project facts. Start from `<kit>/templates/CLAUDE.<stack>.md` |
| `.claude/gate` | The full test command. The first line that is not a comment runs. An npm `gate` script also works. Without one, the kit works it out; `gate.mjs --init` saves that so you can edit it |
| `.claude/vendored.txt` | Third-party paths that nobody edits, one pattern per line |
| `STATUS.md` | Now, Next and Decided, in about 30 lines. Start from `<kit>/templates/STATUS.md` |

A repo that still has `HANDOFF.md` or `pending_work/` keeps working: session start names those files until you move them.

Then build the reuse index in the project folder. For a Frappe bench, add `--site <dev-site>`:

```bash
node <clone>/kit/index.mjs
```

## 7. Test, ship and deploy
**Run the gate.** It records a pass for the current commit:

```bash
node <clone>/kit/scripts/gate.mjs
```

It prints one line when it passes and only the failures when it does not. The full output is in the log file it names; add `--verbose` to watch it run.

**Test only what you changed.** The script finds the tests that belong to the changed files and picks Vitest, Jest, Cargo, pytest or Frappe. For Frappe, it takes a free test site from the pool; add `--site <dev site>` only when there is no pool:

```bash
node <clone>/kit/scripts/test-changed.mjs
```

It lists files that have no test. It does not replace the gate.

**Findings.** After a pass, the gate lists things to look at on the lines you changed: possible secrets, Python errors and Frappe mistakes. They never fail the gate. To see them alone, run `node <kit>/scripts/check-changed.mjs`.

Add `--reuse` to the gate to skip the run when the same command passed on this commit in the last 2 hours and nothing has changed. `git ship` does this by itself.

**Ship a feature branch.** Commit first. This updates the branch from main, runs the gate, opens a pull request, squash-merges it and deletes the branch:

```bash
git ship
```

Add `--dry-run` to preview it.

**Deploy.** A recognised deploy command runs without a prompt only when all of these are true. Otherwise the hook asks you.
- The project's SSH key file is in the project folder.
- The repo has its own gate, and it passed on the current commit in the last 2 hours.
- There are no uncommitted changes to tracked files.

## 8. What the hooks stop

| Action | Result |
|---|---|
| Force-push, or push with `--all` or `--mirror` | Blocked |
| Reading `.env`, key, credential or site config files | Blocked |
| Editing vendored code | Blocked |
| Using a protected site (real data) | Blocked; a backup asks first |
| Migrating a Frappe site that is not a dev site | Blocked |
| Migrating a local dev site | Runs, no backup needed |
| Medusa migration | Runs on a local database; else asks; production blocked |
| Dropping or restoring a database | Asks |
| Adding a package that ships, or creating an app | Asks; development-only packages run |
| Publishing a package | Asks |
| Discarding work, such as `git reset --hard` | Asks |
| Kubernetes changes | Run in your own dev namespace; else ask |
| Stopping or removing local Docker containers | Runs; deleting volumes or images asks |

**A normal `git push` is not stopped by a hook.** Claude's rules tell it to get your yes first.

If a hook is wrong, Claude should tell you and wait. Fix the rule in the kit; do not work around it.

## 9. Skills
Claude loads these by itself. To load one by hand, type `/foreman:<name>`.

| Skill | Use |
|---|---|
| `frappe-dev` | Frappe, ERPNext, HRMS |
| `medusa-dev` | Medusa v2 |
| `nextjs-js` | Next.js, Payload, JS sites |
| `rust-dev` | Rust and Tauri |
| `other-stack` | Go, Flutter, Python, Tally, Docker |
| `enterprise-core` | Money, permissions, ledgers, sync |
| `ui` | Any screen: approvals, TonalDepth, screen tests |
| `creative` | Marketing, images, video, voice-over |
| `orchestrate` | Large or parallel work |
| `consolidate` | Closing out a project |
| `tidy` | Cleaning up; only you can start it |
| `suggest` | Add faster-work suggestions to Foreman; only you can start it |

Third-party skills are listed in [SKILLS.md](../SKILLS.md).

## 10. Useful commands
Run these in the project folder.

| Need | Command |
|---|---|
| Find duplicate fields, DocTypes or models | `node <kit>/dupcheck.mjs` |
| List Frappe changes that live in no app | `node <kit>/driftcheck.mjs <site>` |
| Search current Frappe docs | `node <kit>/scripts/frappe-docs.mjs search <term>` |
| See the model chosen for a task | `node <kit>/scripts/route.mjs "describe:<work>" --no-log` |
| Show or set up the developer tools (the kit install does this) | `node <kit>/scripts/devtools.mjs [setup]` |
| Quick type check | `node <kit>/scripts/typecheck.mjs` |
| See which screens changed | `node <kit>/scripts/screens.mjs <name>=<url>` (add `--approve` to accept the new look) |
| See Claude usage per day | `ccusage` |
| Delete Rust build files older than 30 days | `cargo sweep --time 30` |
| Check memory, swap, load and disk | `node <kit>/scripts/health.mjs` |
| See running heavy jobs | `node <kit>/scripts/slot.mjs status` |
| Link a repo's secrets from the shared folder | `node <kit>/scripts/secrets.mjs link` |
| Look up a rule | `node <kit>/scripts/rules.mjs show <id>` |

## 11. Settings for one computer
Edit `~/.claude/foreman.local.json`. Keep machine, site and customer names here, never in the kit repo.

| Setting | Meaning | Default |
|---|---|---|
| `codingRoot` | Folder that holds your projects | Set at install |
| `heavySlots` | Full test runs allowed at once | 2 |
| `minFreeGB` | No new worker starts below this free space | 30 |
| `devNamespaces` | Your own Kubernetes dev namespaces, where changes run without asking | None |
| `localDatabases` | Repo folders whose database is local, for Medusa migrations without asking | None |
| `maxParallel` | Headless workers at once; 0 means no limit | 3 |
| `tools` | `false` leaves out all developer tools | On |
| `toolsExclude` | Tool ids to leave out, from `kit/devtools.json` | None |
| `devSites` | Extra site names to treat as dev sites | None |
| `protectedSites` | Extra sites with real data | None |
| `prodPatterns` | Text that marks a production target; matching commands ask | None |
| `health` | Limits for the machine health check | Built in |

## 12. Updates and lessons
- **Updates:** nothing installs by itself. Update with these two commands, then restart Claude Code:

```bash
git -C <clone> pull --ff-only
```

```bash
node <clone>/kit/install.mjs --update
```

- **Go back:** check out an earlier commit in the clone, then run the second command again.
- **Lessons:** Claude saves them on your computer. Entries name the project. To send them to the team:

```bash
node <clone>/kit/scripts/contribute.mjs flush
```

## 13. Change a rule
Rules live in `kit/rules/`, one file per group. The rules that every session loads are limited to 20 rules and 750 words. Edit the file, then regenerate the other copies:

```bash
node kit/scripts/rules.mjs
```

Never edit `RULES.md` or the rule blocks in skills by hand. Commands to add, move or retire a rule are in [kit/rules/README.md](../kit/rules/README.md).

## 14. Problems

| Problem | Fix |
|---|---|
| No `project:` line at session start | Run `install.mjs --doctor`, then restart Claude Code |
| "hooks are vX but scripts are vY" | Run `install.mjs --update`, then restart |
| `test-changed` exits with 3 | No test belongs to the changed files. Add one, or run the full suite |
| `gate: none defined` | Add `.claude/gate` |
| Gate waits for a heavy slot | Another full run is active. Check `slot.mjs status` |
| Health says `hold` | No new worker starts. Close apps, or adjust `health` in the local settings |
| A worker stops as "over budget" | It used 150% of its estimate. Choose continue, simplify or stop |
