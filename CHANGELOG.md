# Changelog

## 3.5.3
- Guard: a copy out of a protected site is allowed (`cp`, `rsync`), so its backup can be saved elsewhere. Copying into it, moving, linking and deleting stay blocked.
- `worker.mjs`: a unit's worktree is `<program>--<unit>`, so units with one name in two programs no longer share a folder. Older worktrees stay in use. A folder that holds other work blocks the unit.
- Review page: an approval carries the version that was shown. A file changed since then is refused, and `programs.mjs pending` lists it again.
- `consolidate.mjs`: names every unmerged branch of another clone, also when that clone's remote is not called `origin`.
- `tidy.mjs`: keeps a worktree that holds ignored files other than build output, for example a local database.
- `programs.mjs`: one writer at a time, and a registry that does not parse is never overwritten.
- Command output up to 256 MB is read whole; output that is cut counts as a failure.
- Two lessons from the inbox.

## 3.5.2
- `sites.mjs`: a spare is handed out only when it is finished; a half-built one from a dead run is replaced. A site is deleted only when its folder holds the mark that this script wrote, so a hand-made site with the same name stays, in this bench or another. Delete keeps older archives of the same name.
- `gate.mjs` and `git ship`: a pass is recorded only for the code that was tested. With uncommitted changes, or a commit made during the run, it prints "PASS but not recorded" and the reason. Commit first, then run the gate.
- Local config: files are written whole. A `foreman.local.json` that is not valid JSON is never overwritten; the session start says so, and the guard asks before every bench command.
- The installer keeps every setting in the local config, also ones it does not know.

## 3.5.1
- Guard (Node and Rust): it reads a command line as a shell does, so comments, continued lines, here-docs, `${x}` and quotes no longer hide a command or cause a false block. Text that `bash -c`, `eval` or a shell here-doc runs is checked like a typed command.
- Guard: keywords (`then`, `do`) and wrappers with options (`sudo -u x`, `timeout 5`, `xargs -n 1`) are looked through; options before the verb (`kubectl -n x delete`) no longer skip a question.
- Guard: a protected site is matched in any case, behind a wildcard and in redirects. Bench commands in a container are checked. A migrate of a non-dev site inside `bash -c` is now blocked, as it is when typed directly.
- Guard: new questions for `git switch -f`, `git checkout -B`, `docker volume prune`, more publish forms and remote repository deletes. `.env*` globs, `git show REF:.env` and `.netrc` count as secrets; `.env.local.example` does not.
- `consolidate.mjs finish` stops when the checkout is not on the target or has uncommitted changes, and deletes only merged work branches (`unit/`, `feat/`, `fix/` ...).
- Consolidate starts only when the user asks. Workers name no Frappe site, so tests use the free pool site.
- Audit findings that stay open: `docs/programs/foreman-audit/findings.md`.

## 3.5.0
- Frappe bench: one bench, few sites. A task that changes the schema or runs beside another gets its own scratch site, made and deleted by the new `kit/scripts/sites.mjs` without asking (F26, P04, E28, E32, E35). It renames a ready spare, else loads a prepared database, else installs in full.
- Guard (Node and Rust): a drop, restore or reinstall of a site recorded as `keep` or `client` asks; other local dev sites stay unasked, as in 3.4.1. It also asks before `bench update`, before writes to a site recorded as `client`, and before connector write calls to a live site.
- Monthly update rule F29 with `kit/patterns/bench-update.md`; the session start says when the installed Frappe release is over 35 days old.
- No backup before a migrate of a local dev, test or scratch site. A delete of a merged branch or clean worktree needs no yes (E07).
- Lessons: FG38 merged into FG01; FG17, FG37, FG57 and FG64 no longer conflict with E10 and P06.
- `sites.mjs` removes a half-made site when `new-site` fails, and names the app that was installing.
- The installer keeps `sites`, `testSites` and `benchDb` in the local config.

## 3.4.1
- Guard: no prompt on local dev sites for `bench drop-site`, `restore`, `reinstall` or a migrate inside `bash -c` (owner). A `$S` that the same command sets is read, so `set-config` and `execute` stop asking. E28 text changed to match.
- Guard: `bench` behind `timeout`, `lockf` or `flock` is checked like a plain call; a protected site could slip through before.

## 3.4.0
- Questions (owner): a local merge inside an approved plan needs no new yes (E07, P09); a push, publish, remote merge and delete of unmerged work still do. A swap to TonalDepth parts needs no approval per screen (U01). Choices that are easy to undo are made, and listed at the end as "Decided for you" (E04). Open questions go together in one prompt (E37).
- New hook `ask-hint.mjs` (report only, Node only): when a question looked covered, the session reads one line about it. Claude Code delivers that line with the answer, so it helps the next question. It stores nothing.
- `insights` counts questions by kind, from the transcripts and without their text. Foreman shows the kinds on the numbers page.
- Planning (owner): one `plan.md` per program (`kit/templates/plan.md`), with a requirement table that has a reuse column. A wireframe only for new or changed screens; an architecture note only for new data or a shared contract. The mini pack uses the same table; a brief has one marked block for the features to use.
- The review page and `programs.mjs next` approve what exists. A missing pack blocks only when the plan lists it, or when it was approved and is gone. Long files and empty reuse marks are only reported. Programs without the new plan keep their G1, G2 and G3 files and approvals.

## 3.3.2
- New `kit/os/`: one data file per operating system (`macos.json`, `linux.json`, `windows.json`) and `common.json`. `kit/lib/os.mjs` (Rust port: `os.rs`) loads the common file and this system's file, never another system's.
- Session start: in zsh, an unmatched wildcard such as `--include=*.js` now reaches the program, as in bash (398 failed commands in 14 days). It applies to Claude's shell commands only, not to your own terminal.
- Session start: one `shell:` line. On macOS: use the Edit tool, not `sed -i`. Where uv is installed: `uv run --with pillow` for Python image scripts.
- Tested by simulating each system. Windows and Linux are not yet tried on a real computer.

## 3.3.1
- `maintain.mjs` reads `inbox/*.json` from the `inbox` branch and never merges it: other files of that branch could change kit code on `main`. Nothing in the checkout changes before the yes, and a `main` behind `origin/main` stops with the pull command.
- `maintain.mjs`: a release no longer drops its lessons (`git add` named the removed `LESSONS.md`).

## 3.2.0
- Orchestrate: units run headless, critical and large ones too (owner). The Claude app starts a visible session at most at the coordinator's own setting: of 424 starts that asked for more, 420 ran lower. Headless runs all got what they asked for. A visible session is for work the user wants to watch or decide: `Session: visible` in the brief. The route-guard warning says the same (Node hook and foreman-hook).
- `worker.mjs`: a failed run that used no tokens is a failed start (`no-start: <cause>`), for a login, a usage limit or a missing `claude`. It raises no model, does not count as failed work and leaves the question open. Older log lines count the same way.
- `worker.mjs <slug> <unit> --visible started|finished|failed` logs a visible session. A unit in one never starts twice, and `next` sees when it ends.
- `programs.mjs next`: while a step waits for the user, a `meanwhile` line names the first step that needs no user.
- Machine health: swap growth counts only against a reading of the last 10 minutes. The first start of the day no longer meets a false pause.

## 3.1.2
- `test-changed.mjs`: a style change runs the tests that name the file. "No test needed" appears only in a repo without style tests (3.1.1 said it everywhere, also in TonalDepth).
- A run waits at most 10 minutes for a test site (`--wait <minutes>`), then stops and names who holds it.
- `slot.mjs run --site <site>`: one run per test site, with the lock `test-changed.mjs` takes. The command printed for a Frappe worktree uses it.
- A pass on the same code counts on every site of the bench (owner), now fixed by a test.

## 3.1.1
- Tests follow how new and how risky the work is (owner). New `kit/templates/test-levels.md`: style, connection, changed, new, critical. E06, P09, the stack skills, the worker and the brief point to it. A run over one minute waits until the change is complete.
- `test-changed.mjs`: prints the exact command when no test belongs to a file, a full suite is needed or a run cannot start. Finds Python tests that import the changed module. Uses uv, a virtual environment or `python3`, and unittest when none has pytest; unittest that finds 0 tests is "cannot run", never a pass. A DocType JSON runs its own test. A style change needs no test.
- Frappe: `testSites` in the local config is a pool. A run takes the first free site and waits only when all are busy; one run per site at a time. A worktree is still refused, now with the command that loads its own code.
- `insights.mjs`: counts only commands that run something, not ones that name a test tool. Splits full runs, runs over 5 minutes and minutes inside the tests. `node kit/foreman.mjs tests [days]` prints them.
- `gate.mjs --escaped <kind> "<one line>"` records a bug found after a passed gate.

## 3.1.0
- New `programs.mjs next <slug>`: reads the approvals, briefs, tracker, questions, logs, git branches, machine health and last gate pass, and prints one next step, the reason, the command and who acts. It starts and writes nothing. Missing or disagreeing files are named. A visible session leaves no log, so its branch state is shown.
- Orchestrate: one table of events (event, action, script, who) replaces the prose it overlaps. The skill is no longer than before.
- `worker.mjs` prints the next step below its result line. `--answer` marks the unit's lines in `questions.md` as `[answered]`; `programs.mjs pending` and the desktop app count only open lines.
- The brief parser moved to `kit/lib/brief.mjs`. `health.mjs` has `peek()`, a reading that stores nothing.

## 3.0.13
- Orchestrate: the program approval counts as the user's request for unit sessions; a refused start runs headless. The route-guard step says the guard warns, not blocks, a setting above the caller's.
- Routing: Sonnet and Opus model ids are 5.6.

## 3.0.12
- Route guard: a session start above the caller's own model or effort is no longer blocked (owner). It goes ahead with a WARNING in the call's reason and the routing log. The block stopped coordinators from starting sessions after a restart. Node hook and foreman-hook changed together.

## 3.0.11
- The self-updater is gone (owner): `update.mjs`, the daily release check at session start, `install.mjs --rollback` and Foreman's "Go back a version". It never worked for 2.x or 3.x: no release has a signed tag. Update with a pull and `install.mjs --update`; go back by checking out an earlier commit first.

## 3.0.10
- Foreman: Instructions opens on a new Read view. One row per set, opened in place: plain titles, bullets, reason, who makes sure. Search, filters, print, and "I checked this set", which notices later changes. Today's screen stays as "Edit and fix".
- Rule sources take `title:` (rule) and `purpose:` (group) for people. All 88 rules and 14 groups have them. Claude never loads them.
- Rules audit pass 2, by type of instruction (notes in `docs/programs/rules-audit/pass2/`). Check labels say what is really enforced. FG52 merged into FG04, FG11 into FG69; OG07 moved to Frappe. Every lesson source is a stack, `kit` or `inbox`.
- Guard: `xargs echo` of a force-push text is no longer blocked. A database drop inside `psql -c` or `mysql -e` asks. Seven more commands that read secret files are caught. `gh pr merge` and deleting a remote branch or tag ask first (E07, owner). Every message names its rule.
- Owner decisions: E10 says read or edit; the promo-video folder is creative rule V09 (was lesson OG10); consolidate makes the one push at the end of a program; clone addresses may stay in the README and the guide; B03 gives the Frappe way to store exact amounts; B12 allows the `gst-india` provider at checkout.
- `ui-hint`: covers the remote-computer tools and deletes its old marker files.

## 3.0.9
- Rules audit follow-ups. New `ui-hint` hook (report only): the first computer-use or Chrome call of a session prints the E26 line once. N03 retired (the web template names the checks). Lessons RG09 and OG26 now live in `lessons/parallel.md` (orchestrate), OG10 in `lessons/creative.md`.
- Orchestrate skill 1,388 to 1,125 words (P06 and P12 moved to reference); frappe-dev 829 to 735.

## 3.0.8
- Rules audit (all 98 rules; findings in `docs/programs/rules-audit/findings/`). Global rules 17 to 16: C02 merged into E37. P03 and P10 retired (scripts enforce them). Reworded core, stack and workflow rules; F21 names `IntegrationTestCase`; Medusa rules tell v1 from v2.
- Orchestrate, creative and frappe-dev skills shorter; most P and V rules moved to reference files. Lessons merged and retired; lesson sources name stacks, not projects.
- Guard: `git checkout -- <paths>` asks only when a path has uncommitted changes; `worktree remove --force` only for a dirty or unpushed worktree; `rm -r $VAR` expands the variable first. Every ask ends with the E20 line. Node and Rust hooks match (503 parity cases).
- Route guard: a `set_session_effort` or `set_session_model` on the session itself counts at once, not from the next turn.
- `check-changed.mjs`: eight report-only checks (F13, F28, M10, R01, R02, R05, E25, V02). `ste.mjs` also reads lessons and patterns. `rules.mjs --check` reports a retired id still cited.
- Protected sites live only in the local config; `guard-rules.json` holds none.
- Words loaded by the global block and skills: 6,353 to 5,480.

## 3.0.7
- New rule E37: every message over one line is labelled. One answer sentence, then **Telling** with Done (with proof), Open (with owner), For you (numbered steps), CAUTION and NOTE, then **Asking** (one question, 2 to 4 options, recommended first, each with its result). Empty labels are skipped. The end-of-task report uses the same labels.
- C02 is shorter: the label text moved to E37.

## 3.0.6
- Consolidate: new `kit/scripts/consolidate.mjs`. `stock` lists the target branch, this checkout, worktrees and every other clone of the repo on the computer (same first commit), with unpushed commits, unsaved files, stashes and sessions matched by real path (a symlinked folder counts), unmerged branches, remotes and version clashes. `finish` runs the gate, writes the gate line into the last commit, pushes to the upstream only, deletes merged branches there and runs `tidy.mjs --merged`.
- Consolidate no longer pushes to every remote: mirrors such as the GitHub copy follow their sync job, and a dead remote is reported. Two branches or clones that set the same version, or one at or below the target's, get the next free version. STATUS.md is updated before the push.
- The consolidate skill is a third shorter (721 to 478 words) and keeps every step.

## 3.0.4
- The account Instructions step now comes from one place (`kit/lib/account.mjs`) and fits the system Foreman runs on: on macOS, Claude menu > Settings (Cmd+,); on Windows, Settings (Ctrl+,) with the kit path written in full; on Linux, claude.ai in a browser.
- The installer, the Foreman setup screen and Foreman's Instructions list ("Your personal instructions", with a Copy lines button) show the same place and lines. The list names the installed kit, not the source clone.
- The lines name `mithtech/foreman` and, on macOS and Linux, a `~/` path; on Windows the full path.

## 3.0.3
- The repo and folders are now named `foreman`: Forgejo `mithtech/foreman`, GitHub `Mithtech-Bengaluru/foreman` and `suparikoli/foreman`, folder `~/foreman`. The old addresses redirect.
- The installer, `clean-install.mjs` and the app's first run use `~/foreman`. A clone in `~/mithtech-kit` is still found; on the owner's Macs it is a link to `~/foreman` until 3.1.0.
- The installer's "ONE STEP FOR YOU" lines name `mithtech/foreman`: change the line in the Claude app's account instructions once.
- The desktop app's updater reads from `suparikoli/foreman`. Apps already installed follow GitHub's redirect.
- Foreman finds the kit's own project under either folder name.
- STATUS.md: old command names, stale 2.6 lines and the 3.0 version question removed.

## 3.0.2
- The route guard gives every new session at least Sonnet, unless its route is `light` or `intake`. A coordinator could set Haiku for a task that later grew (a tidy became Rust and guard changes); the guard now raises it.
- The guard also reads the calling session's effort from its transcript. A routed, floored or set effort above it is blocked, because the Claude app lowers it without a word; a default effort is capped and the log says so.
- The block message says to raise the calling session with `set_session_model` and `set_session_effort` (`self`); the app asks the user.
- Checked live: the guard's fill reaches the started session (2026-12-19: filled Sonnet/high, ran Sonnet/high).

## 3.0.1
- Fix: the route guard no longer guesses a session's model from words in its brief. A brief with "status", "docs" or "cleanup" started sessions on Haiku. A session with no route now gets Sonnet with medium effort; subagents still match their work words.
- The route guard reads the calling session's model from its transcript. The Claude app starts a session at most on the caller's model and ignores a higher one without a word, so the guard now blocks a routed or set model above the caller's and says to switch with `/model`. A start with no route is capped at the caller's model.
- Orchestrate: the coordinator runs on the highest model any of its sessions needs.

## 3.0.0
- Desktop app Foreman (Tauri 2) for macOS, Windows and Linux: first run, tray, signed updates. Builds: `.dmg` (arm64, x64), `.AppImage`, `.deb`; Windows untested.
- The app's first run can remove an old kit (list first, a copy kept) and install Foreman; a stop shows its reason and Check again.
- Coding folders: several folders and a drive scan for projects (`kit/lib/folders.mjs`).
- `install.mjs --from-app`, `programs.mjs pending --json`, `foreman.mjs --port 0`.
- The Mithtech kit is now **Foreman**, one product with its app. Plugin and marketplace `foreman`, so skills and agents are `/foreman:<name>` and `foreman:<agent>`. Files are `~/.claude/foreman.local.json` and `~/.claude/foreman/`, variables `FOREMAN_*`, block markers `<!-- foreman:... -->`. Rule ids are the same. The repository and the folder `~/mithtech-kit` keep their names for now.
- An install or update moves an old setup by itself (originals in `~/.claude/foreman-old`). Old `MITHTECH_*` variables work for one more release. `--update-projects` replaces old project blocks.
- `clean-install.py` is now `kit/scripts/clean-install.mjs` (Node, no Python needed). It also removes hooks, plugin entries and the skills the kit installed.
- Phone notifications through Claude push (Remote Control): a failed gate and a program that waits for approval ask the session for one PushNotification.
- Cloud sessions (claude.ai/code): `install.mjs --cloud` (on by itself when `CLAUDE_CODE_REMOTE=true`) installs the plugin, rules and skills and skips the machine setup. The setup script for the cloud environment is in `docs/cloud-sessions.md`.
- Fix: the installer fetches TonalDepth (look of Foreman) from npm.po5.in. It asked the public registry and failed with a 404 on computers without a scope line in their npm settings.
- Foreman, first version (`node kit/foreman.mjs`): see, sort, search and edit every instruction of a computer, with suggestions, workflow, time and tokens, scripts, tools and cleanup in the browser. Answers only to this computer, with a key per start. Command `/mithtech:suggest` adds suggestions.
- `test-changed.mjs`: runners side by side, one app setup for several Frappe modules, no second run on the same code (`--again`), `--failfast`. Worked-out gates run lint and types first, side by side.
- `dev-sync.mjs`: loads changed Frappe documents and fixtures into a dev site without a full migrate.
- `rules.mjs edit` and `rename`. `tidy.mjs --json` and `--pick`. Developer tools on Linux (Homebrew, uv or cargo).
- Foreman, Work: every project, kit or not, with branch, unsaved and unpushed work, worktrees, STATUS.md Now and Next, what waits for you, programs and recent Claude sessions; which projects need cleanup. Programs open their review page inside Foreman.
- Foreman, AI and models: model and effort per kind of work (`routing.json`, checked, agents synced), MiniMax on or off per use, other AI helpers on the computer with what each is for. Claude follows it: the session start prints one `agents:` line, and `minimax.mjs` refuses a use that is off (E36).
- Foreman, Clean up: remove skills, plugins and MCP servers that do not come from the kit, with a copy kept (secret values are not copied).
- Start Foreman without a terminal: the installer adds a shortcut (macOS and Windows Desktop, Linux app menu); `--no-shortcut` skips it.
- Overlaps settled: `site.mjs` owns the site rules of the guard; `tidy.mjs rules` uses `problems()`; `conflicts.mjs` reads `userFiles()`; review logic is in `lib/approvals.mjs`; `programs.mjs pending` and Work share `lib/programs.mjs`.
- Foreman, Instructions: Kit, This computer and Projects apart; filters that combine; Fix with a preview, a copy and one undo; problems in hooks and blockers (broken settings or hooks, a hook twice, allow rules that skip a kit check, blocks worked around, asks always answered yes) and a box to try a command; a view per type (lessons, skills, commands, agents, MCP servers, path rules, memories).
- Foreman, What Claude reads here and Analytics, from local records only; `usage.mjs` reads only what is new. The guard writes a report-only log of asks and blocks, without command text.
- Foreman navigation: grouped menu with counts, an address per screen, one Go to box (Ctrl or Cmd K), TonalDepth Select.
- `rules.mjs retire` retires a lesson too; its id stays reserved.
- Foreman problems: "Out of date" for generated copies (the kit block in the global CLAUDE.md, an installed kit behind the source, stale RULES.md or skill rule blocks); "Twice" for one sentence in two files Claude reads in the same session; STATE.md counts as an old handoff file.
- Guard tests: force-push inside a here-doc, `ssh`, `eval` or `xargs`.
- Skills: Frappe runs `dev-sync.mjs` after a DocType change and a full migrate only for patches, the gate and production; JS and Medusa run `typecheck.mjs` while building.

## 2.6.1
- `clean-install.py` (macOS, Linux, Windows; Python standard library only): removes an old kit and installs the current one. It previews first, asks once, keeps copies in `~/.claude/mithtech-kit-old`, and keeps your own rules, memories and local settings. Old kit folders with unsaved or unpushed work stay.
- `tidy.mjs --apply`: cleans without Claude, so without tokens. It asks y/n for merged work, build folders, old Rust builds and old kit copies, and runs only in a terminal. New area `kit`.
- Orchestrate uses the same script at program end; the cleanup agent is gone. The orchestrator records the lessons.
- Consolidate ends with `tidy.mjs --merged`: a script, not Claude, removes merged branches and clean worktrees after the push, and skips any in use. A branch without a commit of its own stays, because it may be work that has not started.

## 2.6.0
Faster workflow (owner approved 2026-12-15). Blocks for secrets, real data, force-push, production and database drops are unchanged.
- Screens (E14, U01): one approval, the wireframe. No flow, UI review or small-change screenshots.
- Plans (E04): an M task has one approval; the points are listed in the plan. F27: no docs lookup for S. E06: status and lessons only after a bug fix or an M or L task.
- Large work: one approval for the whole program ("Approve everything" in `review.mjs`), no "Start wave N?", no sprint goals or retros, no integrate unit.
- Tests (P09): no full suite per unit; one full gate after the batch. A checker only for units with a floor or 250k tokens or more.
- Sessions (P16): one for most work, at most 3 at once (`maxParallel` default 3) and 2 waves. P07: a director only for three or more programs.
- Guard: starting, restarting or pulling local Docker Compose services no longer asks; `down` and `rm` still do.

Looser checks for local development (owner approved 2026-12-15: the local sites hold no real data):
- A dev-site migration needs no backup (E28). A Medusa migration runs on a local database (`DATABASE_URL` on this computer, or the repo in `localDatabases`).
- Unasked now: stopping and removing local containers, `offload down`, Kubernetes writes in your own `devNamespaces`, and development-only packages. Still asked: volumes, images, remote Docker, `offload down --workspace`, cluster-wide objects, volume claims, and packages that ship.
- A unit with the money or permissions floor gets its own full test run. Disk floor 30 GB (was 60).

Tools and overlaps:
Developer tools, steps 2 and 3. The kit does the work, so no other repo is edited and nothing new blocks.
- `gate.mjs` works out a gate when a repo declares none: lint, types and tests from `package.json`, Cargo, pytest, or a Frappe app when one dev site is set. `--init` saves it. Such a pass does not unlock a deploy.
- `check-changed.mjs`, also after each gate pass: secrets (gitleaks), Python errors (Ruff) and Frappe rules (Semgrep), on changed lines only. It reports and never fails the gate.
- `test-changed.mjs` uses cargo-nextest when it is installed.
- The kit install sets up the owner's chosen tools (`kit/devtools.json`) on macOS (Homebrew) and Windows (winget), with npm, cargo and uv for the rest. A failed tool never stops the install. Off with `--no-tools`, `tools: false` or `toolsExclude`. `devtools.mjs [setup]` does it alone.
- `typecheck.mjs`: quick type check with TypeScript 7. `screens.mjs`: compares screens with approved images (light, dark, phone) and lists only the changes.
- Fewer false blocks: here-docs, quoted text and file names no longer count as nested shell commands; a search pattern that holds `env` is no environment dump. Swap alone no longer holds back workers; it counts only with under 30 percent memory free.
- Overlaps removed (owner, 2026-12-15), same duties: how to test is in `worker.md` and the brief, how to check in `checker.md`, stack gate commands in `gate.mjs` (now also Go and Flutter), cleanup steps in the cleanup agent. N03, O01, R02, F22, P02, P09 shortened. R04 retired: the install caps Cargo at 4 build jobs. `tidy` uses Knip for JS repos.
- Fixed: a site name in a variable (`$SITE`) was refused as "non-dev"; the guard now says to write the name. `git ship` reads the default branch from the server.
- Fixed: `install.mjs --dry-run` updated the plugin for real. It now calls no plugin command.

## 2.5.0
Developer tools, step 1 (owner approved 2026-12-15; plan in `docs/programs/dev-tools/plan.md`).
- `test-changed.mjs`: runs only the tests that belong to the changed files (Vitest, Jest, Cargo, pytest, Frappe). Frappe needs the bench's own checkout and a dev site.
- `gate.mjs` and `git ship` print one line on a pass and only the failures otherwise; the full output is in `kit-gate.log` in the git folder. `gate.mjs --verbose` shows it as it runs.
- Pattern `rename-across-apps.md` (ast-grep). P17 points to it.
- P09, `worker.md`, the worker prompt and the brief name `test-changed`.

## 2.4.0
Second cut of the global rules (owner approved 2026-12-15).
- Global rules: 17 to 16, 900 to about 730 words; `rules.mjs` now refuses more than 750.
- E22 retired: "show diffs" moves to C02; skills say to search the index; the brief template says never to paste code.
- E17: session start prints what to load, what not to re-ask and what to finish. E20: the Route and Floor part goes; the route guard fills a missing route, and enterprise-core and orchestrate say when to set a Floor.
- C02: "no narration, recap or repeated question" and the noun-cluster limit go. Other rules: shorter wording, same duties.
- `/mithtech:tidy [work|rules|deps|disk|lessons]`: a user-only command with a read-only scan (`kit/scripts/tidy.mjs`). It replaces `TIDY <project>` in consolidate; its description stays out of context.
- Each guard block says to tell the user and not work around it. `health.mjs` prints what to do at hold and pause.
- README: where an instruction goes, and which built-in commands to use.

## 2.3.0
Kit rules review (owner approved 2026-12-15).
- Global rules: 20 to 17, 1,172 to 900 words, in 5 files. `rules.mjs` refuses more than 900 words. Ids stay; only E34 is gone (merged into E33).
- New skill `ui`: U01 (screen approvals), E25, E26. E14 keeps the duty to ask, for M and L.
- Changed meanings:
  - E04, E14: an S task with several points, or on a screen, starts without a question.
  - E07: a push, merge, publish or branch delete needs the user's yes typed in that session's chat; a relayed yes does not count. E08: a push inside a deploy needs it too.
  - E17: safety, secret, production and approval rules win over a repo's own workflow.
  - E32: a side chat starts no work; a session leaves nothing of its own behind.
  - E25: one TonalDepth version, no copies. E26: not for the built-in browser or simulator.
  - E06, P09, P10: a worker runs the tests for its files, the checker one full suite per unit, the batch one full gate.
  - P04, F10, F11, F25, F26, B08: conflicts with other rules settled.
- New rules P16 to P19 (parallel by default, renames first, dependencies first, parts table for TonalDepth).
- `STATUS.md` (Now, Next, Decided) replaces HANDOFF.md and `pending_work/`. Session start prints it, cut at 40 lines, and names the skill to load; not for workers. Repos that have not moved keep working.
- Orchestrate: repeated rules removed; director steps moved to `director.md`, P07, P08 and P15 to `reference.md`.
- `TIDY <project>` (consolidate skill): cleans a project's AI instructions, only when the user writes it.
- Stack skills: lessons are searched in `reference.md`; the ten newest no longer load. Repeated steps cut.
- `gate.mjs --reuse` and `git ship` accept a pass of the same command on the same clean commit, under 2 hours old. `gate.mjs --status` shows the last pass.
- `rules.mjs` checks every limit before it saves an edit. The gate runs `--strict`; stale check labels on E10 and E25 fixed.
- Fixed: `skills.mjs docs --check` read the installed kit instead of this checkout; the README's Windows install commands.
- Inbox: 20 lessons added. Guide added: `docs/using-the-kit.md`.
- Removed: ClaudeSetup.md, program kit-rules-v2.2, `ste-score.mjs` with its test and word list, the HANDOFF template.
- Rule sources move from `kit/rules.json` to Markdown: `kit/rules/<NN>-<group>.md` (one group per file) and `kit/lessons/<stack>.md`. Format in `kit/rules/README.md`. Generated files are byte-identical apart from the source-path line.
- `rules.mjs add | move | retire | show`: next free id, old ids kept in `was`, retired ids reserved in `kit/rules/RETIRED.md` and never reused.
- `rules.mjs --strict` fails on a check label that names no known hook or script.
- `.githooks/pre-commit` runs `rules.mjs --check` when rule files are staged (`git config core.hooksPath .githooks`).
- `lib/rulesrc.mjs` is the one loader; `conflicts.mjs`, `ste.mjs` and `maintain.mjs` use it.

## 2.2.7
- `worker.mjs` compares every file a unit changed or committed with its owns list after the run; a file outside blocks the unit (owner 2026-12-15). It catches Bash and python writes the edit hook cannot see.
- Windows support, merged 2026-12-15 (first labelled 2.2.4 on the GitHub copy):
  - Windows and Linux: the kit now installs and passes its gate on Windows; the Linux paths were already in place and stay unchanged.
  - `.gitattributes` keeps LF line endings on every OS. Windows git checked files out with CRLF, so `rules.mjs --check` and `skills.mjs docs --check` reported every generated file as stale.
  - `run()` quotes arguments on Windows, where the shell joins them with plain spaces. Before, `git ship` was saved as `!node` and `claude -p` prompts were split into words. `slot.mjs` and `worker.mjs` quote the same way, the program path included (`C:Program Files
  odejs
  ode.exe` broke skill sync and doctor). On Windows `worker.mjs` passes the worker prompt with `--append-system-prompt-file`, because cmd.exe ends an argument at a newline.
  - `secrets.mjs` tests that symlinks work before it moves a secret. On Windows without Developer Mode it used to delete the file and then fail to link it; now it stops and says how to turn symlinks on.
  - Syncthing's Windows config (`%LOCALAPPDATA%\Syncthing`) is found for the shared root.
  - Paths in installer and worker output use forward slashes on every OS.
  - README: PowerShell install commands, the GitHub copy, and what happens without the `claude` CLI. Installer and README wording says computers, not Macs.
- Process fixes (owner 2026-12-14): P13 caps fix rounds at two, P14 checks brief facts, P15 sets director reporting and lets it batch up to 4 questions, F28 forbids hand-made Frappe connections, B13 masks by field.
- The checker runs the full app suite before PASS; the brief template carries hard rules; the route hook message says not to drop the Route line.
- Session start warns when a project settings file is not valid JSON.
- The 2026-12-14 lessons from project `framith_bridge` in the inbox are covered here; do not add them again.

## 2.2.6
- Voice stays on VoiceStudio (owner 2026-12-14): V02 sends every voice-over to VoiceStudio Rani and forbids MiniMax speech, clone and voice design; V04 (MiniMax speech output) removed; E36 excludes speech. The Rani clone pending item is closed.

## 2.2.5
- New skill `creative` (owner request 2026-12-14). Rule E36: MiniMax does every creative and marketing task (copy, images, video, music, voice-overs, SEO and marketing-health checks); Claude plans and checks. It is a skill rule because the global list is at its 20-rule limit.
- Voice rule set V01-V08 in the same skill: house voice Rani (VoiceStudio profiles, MiniMax clone), masters in `$TTS_OUTPUT/<product>/<lang>/<set>/` as FLAC, batch.py and LEARNINGS.md, owner pace and Hinglish rules, quality checks.
- Installer keeps the `minimax` and `health` local settings on reinstall (it dropped them before).
- `kit/scripts/minimax.mjs`: starts the official MiniMax MCP servers (`minimax-mcp` 0.0.20 and `minimax-coding-plan-mcp` 0.0.5, both MIT) with the key read at launch from `minimax.envFile` in the local config; `mmx` with a temporary owner-only config; `setup` and `doctor`. 5 tests.

## 2.2.4
- Rule E35 (secrets): every test login password and local environment password is 123qwe456; never on production or a site with real data. Owner request 2026-12-11.

## 2.2.3
- Rule F27 (frappe-dev): before a session plans or builds on Frappe, ERPNext, HRMS or another Frappe app, it reads the current official docs, never memory. It also checks the bench for the same name (Frappe 16.60 ships Flow; our own flow apps share the name).
- `kit/scripts/frappe-docs.mjs`: `search <term>` lists same-name apps and core folders on the bench plus matching docs pages from the `llms.txt` indexes (cached 1 hour); `get <url>` prints one `.md` page with its `updated` date, once per 2 hours. No whole doc sets are read. Docs unreachable: exit 3, use the bench source.
- Frappe sessions only: the rule lives in the frappe-dev skill, so other stacks pay nothing.

## 2.2.2
- Restate (E04): before an M or L task, or any request with 3 or more points, restate every point of the request as a bullet, with no limit. Add in scope, out of scope, placement, assumptions and done when, then ask Correct / Change something. This brings back the old C01 headings.
- TOGAF: back to the old project's approach. The ADM mapping and the phase-labelled packs are for L only; the M mini pack is placement, data changes, wireframe and flow, test plan and token estimate. The 2.2.0 M TOGAF section is removed.
- Writing (C02): a text with 3 or more points is written as bullets in ASD-STE100 style (one idea per bullet, active voice, 20 words for an instruction, 25 for a description). Short answers stay plain. The 80 percent bar is removed.
- `kit/scripts/ste.mjs` is optional and out of the gate. It checks bullets only and lists the sentences to fix.
- Scrum cut to three bullets: a sprint goal per wave, done or not done at wave end, a retro of at most 3 bullets. The tracker keeps sprints, requirement status and retros.
- Tests use a fixed health reading, so a busy machine no longer fails the gate.

## 2.2.1
- Rule P12 (machine health): check health before each session start and after each unit ends. Hold: start no new session. Pause: stop sessions (read-only first, then the newest committed worker, coordinators last; never during a merge, migrate or commit). Resume one unit at a time.
- New `kit/scripts/health.mjs` (no tokens): free memory, swap, load per core and free disk; exit 0 ok, 1 hold, 2 pause. Thresholds in `health` in the local config. `worker.mjs` refuses a start at hold or pause.

## 2.2.0
- Scrum on waves: each orchestrate wave is a sprint. `tracker.md` now holds the product backlog (only the user reorders it), a sprint goal per wave, the sprint review result and a Keep / Change / Action retro at each wave end (orchestrate section 4a).
- Light TOGAF for M tasks: rule E04's mini pack covers vision, business, data owners, application placement, technology and risk, one line each. Template: the "Mini pack (size M)" section of `kit/templates/pack.md`. The full ADM stays with L in `gates.md`.
- Rule E14 (screens): ask the user which approvals to run, with a recommendation by size: S screenshots only, M wireframe and flow, L wireframe, flow and UI review. Earlier, in 2.1.0 (commit 5137fa5, not in that changelog): E14 was changed to three approvals in order (wireframe, Mermaid flow, UI review), with S tasks asked first.
- Rule C02 (writing): rules, skills, briefs and reports use ASD-STE100 style. New `kit/scripts/ste.mjs` scores sentences (at most 20 words, no passive, no banned words). The gate needs 80 percent for the rules and every skill; lessons are reported only (now 78 percent).
- Route guard: `Route: architecture.` and `Floor: money.` with a trailing full stop now resolve; before, the route was unknown and the floor was dropped. Regression tests added.

## 2.1.0
- Parallel work at scale: no cap on parallel sessions (`maxParallel` default 0). The machine is protected by heavy slots instead: `kit/scripts/slot.mjs run -- <command>` and `gate.mjs` queue full gates, Rust builds and full suites on machine-wide lock files (`heavySlots`, default 2), waiting on lock files only.
- Disk floor: `worker.mjs` refuses a new unit below `minFreeGB` (default 60). `worker.mjs <slug> <unit> --merged` deletes a merged unit's build output; workers get their own `CARGO_TARGET_DIR` and `CARGO_BUILD_JOBS=4`.
- `worker.mjs` never starts a unit that is already running. Headless workers start lean (no MCP servers, no Chrome; `leanWorkers`), about 19k start tokens instead of 54k, commit early and run the final gate in the foreground inside a slot.
- Director level: orchestrate section 5a. One director starts one coordinator per program; `kit/scripts/programs.mjs` registers programs, gives each its own test site and one owner per shared resource, and `pending` lists every program's waiting approvals and questions.
- Rules P01-P11 (Parallel work, loaded with the orchestrate skill), promoted from 22 inbox lessons.
- Lessons inbox processed: 123 stack lessons added (lessons now 152), 6 live-sync lessons dropped as obsolete; inbox empty.

## 2.0.0
- Guard: protected sites (real data) refuse every bench command; a migrate asks unless the site has a backup under 30 minutes old; secret reads are matched by file path, so ordinary searches pass; site config files are blocked; destructive git and `rm -r` ask; a new dependency or a new app asks.
- Deploys (rule E08): a deploy runs without a prompt only when the project's SSH key is in its folder and `node kit/scripts/gate.mjs` recorded a fresh pass on the current commit. Remote database and bench commands, releases and production data changes still ask.
- Live sync is removed: no turn-end commit and push, no session-start sync, no session-end fold, no launchd job, no repo registry, no placeholder folders. The installer removes the old job and its files.
- Work on `main`. Worktrees are allowed and cleaned up at the end: new consolidate skill (`/mithtech:consolidate`), run or offered by orchestrate after the last wave.
- `git ship` ships a feature branch only: PR, squash-merge, branch deleted, back on `main`. It no longer commits for you.
- Rules: 37 global rules merged to 19, each with a reason and the check that enforces it. New: E32, E33, E34, F26. Rare stack rules moved to `reference.md` in each skill.
- Fewer pre-approved commands: checkout, merge, PR writes, `npm run`, a full `bench build` and Medusa migrations prompt.
- No silent actions: the conflict scan reports only; updates notify and need `update.mjs --apply`; unsigned release tags are refused; `install.mjs --rollback` returns to the previous release.
- Lessons stay on the Mac until sent, then go to an `inbox` branch.
- The route guard fills a missing model and effort from the route.
- Project templates carry `HANDOFF.md` and `pending_work/`.

## 1.6.6
- Rule E25 also bans OS-native dropdowns: every pick-list uses the TonalDepth dropdown (Select, Combobox, DropdownMenu), never a raw `<select>`.
- Catalogue: Convers8, AdSignal, Upkeep, Bridge, Depot and Presence added; one WhatsApp app retired.

## 1.6.5
- SessionEnd no longer folds a device worktree past an orchestrator's review. It keeps the worktree and branch, untouched, when live sync is paused for the repo (worktree or main checkout), the worktree has `.claude/owns.txt` (an orchestrated unit) or the new opt-out marker `.claude/no-fold`, the branch left the device prefix, or another Claude session is open in the repo (a fresh `kit-session-*` marker other than its own, in any worktree). The reason goes to the live sync log. Before, the fold pushed an unverified unit straight onto `wip`.
- Live sync never commits or pushes a linked worktree with `.claude/owns.txt` or `.claude/no-fold`.
- Live sync pushes only `wip` and a device branch that already has an upstream. A branch without the device prefix, or one whose upstream was unset, is committed but never fetched, rebased or pushed, and its upstream is no longer set again. Before, the Stop hook pushed any branch with `-u`. A new device worktree is now pushed only at the fold, or after `git push -u origin HEAD`.

## 1.6.4
- The GitHub credential helper uses `GH_TOKEN` (then `GITHUB_TOKEN`) when the environment sets one, as gh does. A job that brings its own token no longer gets the per-owner login instead.
- The installer keeps other `github.com` credential helpers. It puts the kit helper first and replaces only gh's own helper and older copies of the kit helper. 1.6.3 removed every other helper.
- Live sync keeps a partial clone working when `origin` moves. The new `origin` becomes the promisor remote with the same filter, so missing files come from the new host, not the old one.

## 1.6.3
- Live sync reaches private repos of every GitHub account logged in to gh, not only the active one. New credential helper `kit/scripts/gh-credential.mjs` picks the gh login by repo owner: the URL user, then `git config kit.<owner>.githubAccount` (for an organisation), then the owner's own login, then the active account. `install.mjs --live-sync` sets it for `https://github.com` with `useHttpPath`. Before, every private repo of a non-active account failed with "Repository not found" and went offline.

## 1.6.2
- `git ship` works with Forgejo. A non-GitHub `origin` is treated as Forgejo: the PR is opened or updated through its API and squash-merged (it retries while Forgejo is still checking mergeability). The token comes from `git credential fill` for the host, or `FORGEJO_TOKEN`. GitHub repos still use `gh`.
- Live sync follows the registry remote. When `repos.json` names a new remote for a repo (it moved, for example GitHub to Forgejo at `git.po5.in`), each Mac points `origin` at it on the next sync and keeps the old URL as remote `github` (or `old-origin`). It switches only after a fetch from the new remote works; until then the repo reports offline and pushes nowhere, so no work lands on the old, frozen remote.
- `ownerOf` reads the owner from any hosted URL (Forgejo, ssh with a port), not only GitHub.

## 1.6.1
- `git ship` opens and merges the PR on `origin`, even when the repo has an `upstream` remote.
- `git ship` blocks only real `*.sync-conflict-*` files, not file names that contain "sync-conflict".
- Interim disk sweep in the live sync job (`livesync.mjs sweep [--dry-run] [--add-root <dir>]`). Once a day it deletes cargo build targets that are over 3 days old and not in use, under the per-Mac `sweep.targetRoots`. Under 30 GB free it runs every 10 minutes with a 1-day limit. Doctor warns while a Mac has no root. Retire it when the NEXUS cleaner ships.
- Kit tests no longer leak temp folders. `MITHTECH_NO_BACKGROUND` stops the SessionStart hook from starting detached update and skill-sync children, which refilled the deleted temp folder with about 1 GB a run. The temp folder is removed on every exit path, and leftovers older than a day are removed at start.
- The cleanup agent also deletes a merged unit's own build target folder.

## 1.6.0
- `install.mjs --update-projects [--dry-run] [--adopt <CLAUDE.md>]` keeps project CLAUDE.md files current. It rewrites only the kit block (`<!-- mithtech-kit:project ... -->`), fills `{{KIT_BLOCK}}` in new files, and converts an old-template file only with `--adopt`. Each change gets a dated backup.
- It skips work in progress: uncommitted edits to the file, a merge or rebase, an open Claude session, third-party (`pull`) repos and free-form files.
- The five project templates end with the kit block placeholder.

## 1.5.0
- Rules refactor: `kit/rules.json` is the one home of every rule. Rules are grouped by concept (session start, reuse, single owner, placement, task size and approvals, screens and UI, git, secrets, databases, third-party code, testing and done, tokens, communication, then each stack). Each rule has a fixed id and, where one exists, the `check` that enforces it.
- `rules.mjs` now also generates the global CLAUDE.md template from the every-session groups. Stack rules and lessons load only with their skill. Other files (skills, gates.md, two-macs.md, README, ClaudeSetup.md, project templates, SKILLS.md, guard messages, conflicts.json) cite rule ids instead of restating rules.
- One-off gotchas moved to a `lessons` list, filed by stack. The Meta Embedded Signup and Playwright WebView lessons moved to Next.js (NG07, NG08), and the Android 17 lesson moved to Rust (RG02).
- Push-to-main block removed for everyone (guard, deny rules, conflict rule, tests). Force-push and `--all/--mirror` stay blocked. E07 now asks for the gate before a push to main. Design questions for a later control: `pending_work/push-main-block.md`.
- Contradiction resolved toward the enforced behaviour: never edit vendored code (no "unless asked"). Merged: one-question and confirm-first (C01), backups (E28), tax (B12), vendored code (E09). Dropped O04 (it only repeated the every-session rules).
- The TonalDepth path is now `<coding root>/tonaldepth`; install fills each Mac's coding root.

## 1.4.3
- Live sync: the shared root defaults to `<Syncthing "default" folder>/0000.codesync`, found per Mac from the Syncthing config (`--shared-root auto`; an explicit `--shared-root <dir>` still wins). No separate Syncthing folder is needed. Doctor shows the resolved root, checks `SHARED_ROOT` and warns when the root is not inside a Syncthing folder. Docs and Mac mini adopt steps use only the "default" folder.

## 1.4.2
- Live sync: sync commits use local time; a first push reports only new commits. Doctor checks Scalar with `scalar version`. The installer reloads the live sync job when it is not loaded. Kit gate in `.claude/gate` for `git ship`. First release shipped through live sync and `git ship`.

## 1.4.1
- Live sync: repos the job (or `register`) finds start as `off`, never `live`; a repo goes live only by `livesync.mjs register --set <path>=live` (or `newRepoMode` in the local config). Found when the first job run on an empty registry marked 82 own repos live (stopped before it touched any repo).

## 1.4.0
- Live git sync between one person's Macs (`kit/docs/two-macs.md`), opt-in per machine (`install.mjs --live-sync --shared-root <dir>`). Replaces the 1.3.0 Git Town flow and the Syncthing ignore generator (removed; git-town itself is not uninstalled).
- `scripts/livesync.mjs`: launchd job `in.mithtech.livesync` every 10 min commits idle edits on the sync branch `wip`, rebases and pushes; pauses a repo on conflict (`.git/live-sync-paused`, notification) and goes on with the rest; refuses secrets and files over 50 MB; never pushes main. Registry `<shared>/coding/repos.json` (relative paths; live / pull / off), placeholders with partial clone on demand, 30-day prune of clean pushed clones, weekly cache clean, `audit` for unpushed or uncommitted work.
- `git ship` (`scripts/ship.mjs`, plain git + gh): sync, merge main in, local gate, PR with the gate result, squash-merge, main merged back into wip.
- `scripts/secrets.mjs`: secrets in `<shared>/secrets/<repo>/`, linked into repos and kept out of git.
- Hooks: SessionStart pulls first, clones placeholders, shows paused repos; new Stop hook commits and pushes each turn and hands a conflict to Claude once; new SessionEnd hook folds a temporary device worktree into wip.
- Installer sets `CODING_ROOT` / `SHARED_ROOT` in settings and the `git ship` alias; doctor checks live sync (job, tools, registry, paused repos, Syncthing not sharing the coding folder, unpushed work, old worktrees). Rule E13 and the global CLAUDE.md line now describe live git sync.

## 1.3.0
- Two Macs, one main branch (`kit/docs/two-macs.md`): Git Town on every repo. New `kit/scripts/flow.mjs` behind the git aliases `git start <task>` (device branch `air/` or `mini/`), `git sync` and `git ship` (sync, local gate, PR with the gate result, squash-merge on GitHub, prune; never pushes main). `git flow-setup` writes the shared `git-town.toml`.
- Syncthing never syncs a git repo: `kit/scripts/stignore.mjs` writes one ignore line per repo (any depth) into a marked block in `<coding>/.stglobalignore` and keeps the user's lines. Runs from the installer, the SessionStart hook (hourly at most) and the launchd job `in.mithtech.stignore` (hourly). `--check` names repo folders that are not ignored.
- Installer: installs git-town, the aliases, the device prefix (`devicePrefix` in the local config, from the host name) and the launchd job. Doctor checks all of them, the ignore block and `git-town.toml` coverage. The local config now keeps `mainPushRepos` across reinstalls.
- Rule E13 and a TWO MACS line in the global CLAUDE.md. The guard blocks `git add`/`git commit` that would stage a `*.sync-conflict-*` file.

## 1.2.0
- Skill registry: `kit/registry/skills.json` is the master list; `SKILLS.md` (generated) says where each skill comes from and how to use it. New `skills.mjs sync|list|add|remove|docs`. Each computer installs missing skills, updates pinned commits and uninstalls skills that master dropped (daily SessionStart sync, every installer run, `--doctor` check). Removed skills go to `~/.claude/skills/.trash`; skills the kit did not install are never touched.
- First registry: founder-skill (11), rea, impeccable, fundraising-skills (10), brag (2), taste-skill, rasterless, anatomy.
- One branch: lessons and catalogue entries go to `inbox/` on main (no `inbox/<machine>` branches); `maintain.mjs` reads and clears `inbox/` on main. The `protect-main` ruleset no longer requires pull requests (deletion and force-push stay blocked).

## 1.1.1
- Installer updates a stale plugin cache even on a plain run; `--doctor` fails when the cached plugin version differs from the kit.

## 1.1.0
- GitHub Free: new rule E12 and a GITHUB FREE line in the global CLAUDE.md. No GitHub Actions or other paid features; gates run locally or on the home cluster (Offload). A conflict rule replaces memories that rely on CI.
- Display names: users see only the product name, never "Framith" or "Mithusa" (F01, M01, checker).
- 34 curated lessons from the Mac mini and MacBook Air inboxes: gotchas for Frappe, business logic, Next.js, Rust and other stacks; orchestrate rules for shared-site tests, briefs, checker sessions, landing and G0/G2 audits.
- maintain.mjs pushes main and the tag atomically.

## 1.0.2
- Routing: every session or subagent gets an explicit model and effort from `routing.json` through `scripts/route.mjs`; a `route-guard` hook blocks calls without them. It never inherits the parent setting.
- Routing: new `marketing` and `marketing-money` routes; Fable model ID is `claude-fable-5-2`.
- UI FLOW rule: any screen change needs an approved wireframe, then software flow, then UI/UX review (TonalDepth, accessibility, light and dark, mobile), with screenshots against them while building. G2 now covers all three.
- Orchestrate starts units as visible Desktop sessions.
- Model probe no longer passes `--bare`, so `claude auth login` sessions work.
- Guard: per-repo `mainPushRepos` allowlist for a plain `git push` from the protected branch; force and explicit pushes stay blocked.
- New pattern `marketing-content-tracking`; catalogue entry `framith_leadtracker`.

## 1.0.1
- Guard hook reads the command structure: quoted text and here-docs are data, so searches and commit messages that mention "git push" or "migrate" are no longer blocked. `git -C`, `cd … &&`, quoted branch names, `-uf` and `+refspec` pushes are now caught.
- Dev-site `bench migrate`, `backup` and `run-tests` are pre-approved by the hook; the wildcard `bench --site *` allow rules are removed.
- Conflict check now covers permission rules: allow rules that skip a kit "ask" (git push, publish, deploys, database restores) are removed, with a backup.
- The installer removes allow rules an older kit version added and this version dropped.

## 1.0.0
- First release.
