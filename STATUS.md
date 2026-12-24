# Foreman: status

## Now
- 3.5.3 (2026-12-24): backups can be copied out of a protected site; audit bugs S7 to S12 fixed; two inbox lessons added. Installed on the Mac mini, pushed. Foreman sessions consolidated.
- 3.5.2 (2026-12-23): six audit bugs fixed (test sites, gate record, local config, installer settings). Pushed.
- 3.5.1 (2026-12-23): audit of 3.5.0; serious guard gaps, the consolidate push step and two wrong instructions fixed. Pushed.
- 3.5.0 (2026-12-23): Frappe bench rules, `sites.mjs` for scratch sites, guard asks before `bench update`, client sites and live connector writes. Installed on the Mac mini. Consolidated 2026-12-23 with 3.2.0 to 3.4.1.
- 3.4.1 (2026-12-23): guard is quiet on local dev sites (drop, restore, reinstall, nested migrate, `$S` sites). Pushed.
- 3.4.0 (2026-12-23): fewer questions and shorter plans: E04, E07, U01, P09 and E37 changed, `ask-hint` hook, question kinds in `insights`, one `plan.md` per program. Pushed. Baseline, 14 days to 2026-12-23: 407 prompts, 63.5 h; 20 merge or look questions by the kit's own count (`insights`); about 13 of 60 sampled prompts avoidable. Measure 14 days after install: 10 or fewer merge and look questions, 5 or fewer of 60, no push, delete or production change without a yes. Then decide on a hook that stops a covered question.
- 3.3.2 (2026-12-23): shell advice and settings per operating system in `kit/os/`; zsh passes unmatched wildcards through in Claude's commands. Windows and Linux only simulated. Pushed. Older system checks stay spread over about 17 kit files; moving them is a separate job.
- 3.3.1 (2026-12-23): `maintain.mjs` reads the inbox lessons without merging the `inbox` branch, and a release keeps its lessons. Pushed.
- 3.2.0 (2026-12-23): coordinator: units run headless at the route's own setting; failed starts raise nothing; `next` adds a `meanwhile` step; visible sessions log start and end. Pushed. Not yet tried on a real program. Later: record whether a unit passes its check the first time, to tune the routes.
- 3.1.2 (2026-12-23): test script fixes: style changes run the tests that name the file, a site wait ends after 10 minutes, and printed worktree commands take the site lock. Pushed.
- 3.1.1 (2026-12-23): tests: levels by how new and how risky the work is (`kit/templates/test-levels.md`, E06); `test-changed.mjs` prints the exact command when it cannot help, uses the repo's own Python or unittest, and takes a free site from the pool; `node kit/foreman.mjs tests` shows where test time goes. Pushed. Baseline, 14 days to 2026-12-23: 120 h added up, 63 h in runs over 5 minutes, 29% inside the tests. Measure again 2026-12-30; target: half the hours over 5 minutes, and count escaped bugs.
- 3.1.0 (2026-12-22): coordinator fix: `programs.mjs next <slug>` names the next step, the orchestrate skill has one event table, `worker.mjs --answer` closes questions. Installed on the Mac mini; pushed.
- 3.0.13 (2026-12-22): session rules: orchestrate text matches the warn-only route guard and says the program approval is the ask; Sonnet and Opus ids 5.6. Pushed.
- 3.0.11 (2026-12-20): the self-updater is removed.
- 3.0.10 (2026-12-20): Foreman Read view (`kit/lib/sets.mjs`, wireframe `docs/programs/foreman/wireframe-sets.html`); rules-audit pass 2 merged from five sessions, notes in `docs/programs/rules-audit/pass2/`. Installed on the Mac mini; not pushed. Other computers need a pull and `install.mjs --update`. To check: that Claude receives the `ui-hint` line in a live session (the command line was at its weekly limit).
- 3.0.9 (2026-12-20): audit follow-ups: E26 `ui-hint` hook; lessons RG09, OG26, OG10 filed; N03 retired. Orchestrate and frappe-dev stay a little over their word targets: less would lose a step.
- 3.0.8 (2026-12-20): rules audit done (98 rules; findings in `docs/programs/rules-audit/findings/`). Global rules 17 to 16 (C02 into E37); P03, P10 retired; stack and workflow text fixed; 8 report-only checks in `check-changed.mjs`; guard asks less on `git checkout`, `worktree remove --force`, `rm -r $VAR`; route guard follows an effort change in the same turn; protected sites only in the local config. Words loaded: 6,353 to 5,480.
- 3.0.3 to 3.0.7 (2026-12-20): repo renamed to `foreman`; consolidate script; rule E37. Owner still renames the remote repos, then `git remote set-url origin https://git.po5.in/mithtech/foreman.git`. MacBook Air move: `docs/programs/foreman-rename/air-steps.md`.
- 3.0.2: route guard; other computers need `install.mjs`. Windows and Linux untested. Wireframe `docs/programs/foreman/wireframe-screens.html` not yet approved.

## Next
- Audit: 8 script bugs (S13 to S20) and some guard and rule points are open, ranked in `docs/programs/foreman-audit/findings.md`.
- Test site pool: `pool-1.localhost` and `pool-2.localhost` are ready (15 apps each, test runs passed) and listed in `testSites`. `pool-1` was adopted, so `sites.mjs delete` refuses it. `framith_quotematch` cannot install on a fresh site (it needs the unit "Nos" before the setup wizard) and needs its own fix; `framith_setter` needs an approval by design.
- Bench sites: 12 are recorded as `keep` (the 5 that did not open and 7 with demo data), so the guard asks before a drop. The other unrecorded `.localhost` sites are dropped unasked; no client data was found in them.
- Bench update of 2026-12-20: finished 2026-12-24. Maintenance mode is off; 11 test sites are migrated, 8 apps rebuilt and opened on a scratch site. Open, owner: the protected site is not migrated. It was backed up 2026-12-24 10:12 in its own backup folder (archives checked, restore not tested); a later backup of that site deletes copies there older than 23 hours. A second, checked copy is in `~/Backups/frappe16-protected-site-2026-12-24`. Scheduled jobs stay paused on test sites (owner, 2026-12-24). Restore test asked by the owner 2026-12-24: the backup goes to the scratch site `restore-check.localhost` (real data: delete it after); ask again before the protected site is migrated. Two package clashes: `bwh_payments` (stripe), `ecommerce_integrations` (boto3).
- App update to the latest stable versions: the owner asked for it "after work ends"; not done. About ten bench apps are behind. Back up first. The owner decides on the backup and migrate of the protected site.
- After 3.5.0: point the site list in the bench `CLAUDE.md` at `sites.mjs list`, replace its `/tmp` test-lock lines, and clean stale `devSites` entries in the local config.
- **`feature-map`** (L, approved, paused in wave 0): `ORCHESTRATE resume feature-map`. Pilot part A is done; its cards and baseline exist only in `<coding root>/feature-pilot/` (no git): do not delete it. Part B needs one free Frappe site with the feature apps, and an ntfy and a GrowthBook server or two named limits. Before unit U3 the owner confirms that the public copy takes `main` only.
- Programs that need attention (`programs.mjs next`): `tradingparty` (a pack changed after its approval), `framith-unify` (older layout, approval not readable), `folio` (the registry names a folder that does not exist).
- `.orca` hooks in `~/.claude/settings.json`: the scripts and the Orca app are there (checked 2026-12-24), so the entries stay.
- Measure again: guard prompts after 3.4.1 (baseline 2026-12-21 to 12-23: 173 asks, 28 denies, about 84 asks for local test sites).
- Tests, offered and not approved: put about 10 fixed bugs back in a scratch copy and compare the old and new test method.
- TonalDepth's faster gate (18.5 minutes reported), its save-and-load tests and the review of the 984 accepted findings are on a branch in its own repo. Proven blocks wait for the feature library.
- Owner: let `test-changed.mjs` run Frappe worktrees itself (it now prints the command). About 70% of Frappe test runs were made that way.
- **`foreman-next`** (L, goes to the next developer): `docs/programs/foreman-next/prompt.md`. Points 3 and 4 touch the MCP servers parked 2026-12-15: confirm first.
- Owner: open suggestions in `docs/programs/kit-rules-review/second-cut.md` not taken up by the rules audit; outside skills overlapping kit rules (impeccable, refero-design, design-taste-frontend, `run` against Offload); old Claude project folders for removed paths.
- Owner: name `devNamespaces`, `localDatabases` and one `devSites` entry in the local config (Kubernetes and Medusa writes keep asking; Frappe has no worked-out gate).
- Owner: 88 links in frappe16, Polemarch_app and 000-marketing point to the Mac mini drive; change nothing until the owner says where the frappe16 bench runs.
- Developer tools: measure again 2026-12-29; Windows install untested; restic has no target; GlitchTip and Uptime Kuma need hosting (`docs/programs/dev-tools/plan.md`).
- TonalDepth screen generator: plan approved 2026-12-15, runs in the `tonaldepth` repo (`docs/programs/tonaldepth-screen-generator/prompt-extend.md`); Foreman screen merges wait for it.
- Other repos: merge HANDOFF.md and `pending_work/` into STATUS.md, one yes per repo. Owner: three script ideas (project check in doctor, shared release step, update all computers).
- Parked: cloud sessions; MCP servers from the kit; Android rule and emulator captures. Foreman (bac78d2): Claude tagging pass waits for the owner.

## Decided
- 2026-12-23 (owner): clean-up of a session's own work runs unasked (scratch sites, spares, build output, merged branches, clean worktrees); this replaces the 2026-12-15 line for those. No backup before a migrate of a local test site. One bench, few sites; never wait on the owner for a test user or a local login.
- 2026-12-23: the guard does not ask before drop, restore or reinstall of a local dev site (E28 changed). In 3.5.0 a site recorded as `keep` or `client` still asks; an unrecorded one does not.
- 2026-12-23: a local merge inside an approved plan, a swap to TonalDepth parts and choices that are easy to undo need no question. Push, publish, production, money, permissions, data, unmerged work, dependencies and scope always do. One plan file per program; new checks only report.
- 2026-12-23: program units run headless, critical ones too; visible sessions only for work the owner wants to watch or decide. The app lowers a visible session to the coordinator's setting.
- 2026-12-23: a test pass on the same code counts on every site of the bench; the sites share one bench.
- 2026-12-23: tests follow novelty and risk (E06): proven and unchanged gets connection tests; money, permissions, data and shared contracts get the module's full suite; slow runs once, when the change is complete; one full gate per push stays.
- 2026-12-20 (rules-audit pass 2): single-project lessons stay; clone addresses may stay in README and the guide; F22 and E35 stay; V05 and M04 may name the owner's own projects; consolidate makes the one push when it follows orchestrate; the self-updater goes; B03 (exact amounts, Frappe way) and B12 (`gst-india` at checkout allowed) reworded.
- 2026-12-20: the guard asks before `gh pr merge` and a remote branch or tag delete (E07). `pkill` and database dumps get no prompt; a plain push stays unasked.
- 2026-12-20 (rules audit, review page): a `/ship` the owner types in the session chat is the E07 push yes; lesson sources name stacks, not projects; protected sites live only in the local config; C02, P03, P10 retired.
- 2026-12-20: the kit has one folder per computer, inside the coding folder (`/Volumes/bay/Coding/foreman` on the Mac mini); no second clone in the home folder.
- 2026-12-20: the repo, remotes and folders are named `foreman`; the company name Mithtech stays (catalogue, package scope, Forgejo org).
- 2026-12-16: phone access to Foreman is not needed; Foreman and approval pages stay on 127.0.0.1 (owner, relayed from a side chat).
- 2026-12-15: cloud sessions load the kit through one environment setup script, not per-repo settings (cloud sessions skip repo marketplaces). Cloud sessions parked: no use planned soon. Phone notifications: Claude push only, no ntfy. Kit commits: GitHub noreply, kit repo only; old commits keep Gmail.
- 2026-12-15: owner approved the Foreman wireframes (`preview.html`, `wireframe-instructions.html`) and the recommendations: a synced skill is removed on this computer only; ccusage only for cost; the installer makes a Foreman shortcut; models stay preset per kind of work.
- 2026-11-18: the guard does not block or ask on plain pushes to main. The rule text needs the yes.
- 2026-12-08: Forgejo is the main remote; the sync job on the MacBook Air copies every push to the public GitHub repo (owner confirmed 2026-12-15), so nothing private goes in this repo. No npm package without a yes.
- 2026-12-14: voice stays on VoiceStudio; no MiniMax speech.
- 2026-12-15: at most 20 global rules; STATUS.md replaces handoff files; rule ids stay when a text changes. Cleanup never runs or is offered by itself, with one exception: consolidate ends with `tidy.mjs --merged` (merged branches and clean worktrees only). `/foreman:tidy` is user-only.
- 2026-12-15: no unnecessary blockers in hooks and gates, and no excess test runs. New checks report only.
- 2026-12-15: faster workflow. Only the wireframe is approved for screens; one approval for a whole program; at most 3 sessions and 2 waves; no full test run or checker per unit (checker only for floors and large units); no prompt before local Docker starts.
- 2026-12-15: local sites hold no real data apart from the protected one, so local development runs without backup checks or prompts. Clean-up still asks once at the end.
- 2026-12-15: customer names never appear in this repo; their lessons use the source `inbox`. Old commits keep the names; the history is not rewritten.
