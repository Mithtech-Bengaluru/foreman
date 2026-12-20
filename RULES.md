# Mithtech development rules

The rules every Mithtech developer follows, with or without Claude, grouped by concept. Each rule has a fixed id.
Sections without a skill apply to every session (the global CLAUDE.md); each stack section loads with its skill.
Generated from `kit/rules/*.md` by `node kit/scripts/rules.mjs`; edit those files (or use its add, move and retire commands), not this one.

## Session
- E17: Follow the session-start lines and load the skill they name before you change code. The repo's own workflow wins over the kit's, except over safety, secret, production and approval rules. *Why: Project facts live in the repo, not in the kit. The hook prints them once; a second workflow beside the repo's own causes conflicting instructions.* *Enforced by: session-start.*
- E33: Run commands yourself; hand one to the user only when you cannot run it, and say why. Use the built-in browser; use the user's Chrome when the task needs their own interaction or a password sign-in. *Why: A command handed over is work handed back (the owner asked often). The built-in browser has no password manager; Chrome does.*
- E20: If a hook blocks or asks wrongly, tell the user and wait; never work around it. *Why: A wrong block is fixed in the kit, not bypassed.* *Enforced by: guard (every block says so).*

## Build
- E04: Size every task. S (bug fix, one field, recipe in `<kit>/patterns/`): one-line reuse check, then build; list 3 or more points and start. M (one feature): get one approval for a mini pack: every point of the request, scope in and out, placement, data changes, wireframe if a page changes, assumptions, done when, test plan, token estimate. L (module, app, program): use the orchestrate skill. Build only what was approved. Show the full item in chat with each approval request. Ask one question at a time: 2 to 4 options, recommended first. *Why: Small work must not wait on process; large work must not start on a guess. A restated point stops a missed instruction before work starts.*
- E01: Check what exists before you build: index, catalogue (`<kit>/../catalog/`), installed apps, plugins, components, built-in features. If something fits or extends easily, stop and say what and where. Keep one owner per master record and setting: link, never copy. Add no dependency without approval. *Why: Duplicate fields, DocTypes and dependencies are the costliest mistakes to undo.* *Enforced by: dupcheck; guard ask (new dependency).*
- E03: Put code in the app, module, plugin or crate that owns its domain; say where and why. Put reusable changes in the generic app behind a setting with the user's pick as default, and the rest in that customer's one customer app. Get approval before you create an app, module, plugin or service. *Why: Customer checks in generic code and one-off apps make every later change slower.* *Enforced by: guard ask (new app).*
- E09: Never edit vendored or generated code: third-party apps, our forks of them, @medusajs core, node_modules. *Why: An edit to vendored code is lost on the next upgrade, or blocks it.* *Enforced by: guard; settings deny.*
- E14: Before you change or test a screen, load the `ui` skill. For M and L, get the wireframe approved before you build. *Why: A screen built before its layout is agreed gets rebuilt. The details load only for screen work.*

## Git
- E07: Never force-push or push --all/--mirror. Every push, merge, publish or branch delete needs the user's yes, typed in this session's chat; a relayed yes does not count. A request to consolidate is the yes for its own merges, deletes and pushes. Run the gate before every push to main and record the result in the PR or commit. Use no paid host features (Actions, required checks, Codespaces, Copilot). *Why: A push or merge cannot be taken back once others have fetched it. A relayed yes cannot be checked.* *Enforced by: guard; settings deny (force-push only); git ship.*
- E32: Work on the repo's main branch; use worktrees and branches only for parallel work, and close it with consolidate. Edit only your files; never stash, reset or switch branch in a shared checkout; pull and read the other side before a push. Leave nothing of your own behind. A side chat hands over the user's words and starts no work. *Why: Leftover worktrees, branches and sessions hide unfinished work; two sessions on one checkout destroy each other's work.* *Enforced by: consolidate skill; guard (destructive git).*

## Data and secrets
- E08: Deploy without asking only when the project's SSH key is in its folder and `gate.mjs` has a fresh pass on this commit; a push in it still needs the E07 yes. Get approval before every production data change. *Why: The owner wants finished, tested work on the server without a prompt; data changes cannot be taken back.* *Enforced by: guard (deploy gate; ask).*
- E28: Back up before you migrate anything but a local development database. Never touch a protected site (real data). Never copy, drop or restore a database without asking. *Why: A migration without a backup, or a test run on real books, cannot be undone.* *Enforced by: guard (protected sites, dev sites only, drop/restore ask).*
- E10: Take secrets from environment variables; keep them out of git, images, logs and shared files. Never read .env, key, credential or site config files. *Why: A secret that enters a transcript, a log or git must be rotated.* *Enforced by: guard; settings deny.*
- E35: Test logins and local passwords are 123qwe456; never on production or real data. *Why: The owner signs in to test sites by hand, often on a phone; one known value removes the need to ask.*

## Done and reporting
- E06: Run targeted tests as you work and the full gate once, before the push. Add a regression test for every bug fixed. Done means: the gate passes, every approved requirement is built and tested with no stub or mock in shipped code, and you checked the result on the real target. After a bug fix or an M or L task, update STATUS.md and record real lessons. *Why: "Done" must mean the same thing every time. One full run per push keeps small changes fast.* *Enforced by: git ship.*
- C02: Answer first, in at most 10 lines unless asked for detail or approving. Show diffs, not full files. Write 3 or more points as ASD-STE100 bullets: one idea, active voice, one term per meaning, at most 20 words per instruction and 25 per description. End a task in at most 8 lines. *Why: The owner reads on a phone between other work. Simplified Technical English is easy to scan and hard to misread.* *Enforced by: ste.mjs (optional, by hand: bullets over the word limits).*
- E37: Label every message over one line. One answer sentence. **Telling**: Done (with proof), Open (with owner), For you (numbered steps), CAUTION (risk to data, code, production or money), NOTE. **Asking**: one question, 2 to 4 options, recommended first, each with its result. Keep this order; skip empty labels. *Why: The owner reads on a phone. Fixed labels show at once what is done, what is open and what needs the owner. For you steps give the exact place or command. The end-of-task report uses them too: branch, commits, gate and deploy under Done; risks under CAUTION; tokens under NOTE.*

## Screens and UI (skill ui)
- U01: S: build; no approval and no screenshots unless the user asks. M and L: one approval, the wireframe. Write the steps, roles, errors, empty and loading states on it. Then build without more design questions: accessibility, light and dark, and mobile are your job, so check them yourself (`node <kit>/scripts/screens.mjs` lists only what changed). A layout change re-opens the approval. *Why: Owner, 2026-12-15: TonalDepth carries the design quality; each extra approval stops work.*
- E25: Build every UI with the published TonalDepth packages (`@mithtech-bengaluru/tonaldepth-*`), all at one version. Never hand-copy or fork its tokens, CSS or components. Use its tokens, Mithtech colours, subtle claymorphism, light and dark modes. No raw colours, outline-only depth or native `<select>`: use Select, Combobox or DropdownMenu. Copy this rule into every UI brief. *Why: One design system, one version: raw colours and native controls drift from it at once.*
- E26: Before a computer-use or Chrome test, move every monitor to an empty desktop (Mission Control); never test over open windows. Built-in browser and simulator captures need no move. Copy this rule into every GUI-test brief. *Why: A screen test over open windows clicks and captures the wrong things.*

## Frappe / ERPNext (skill frappe-dev)
- F01: Name every Mithtech app `framith_<name>` (snake_case). Show users only the product name: `framith_tradedeal` shows "Trade Deal" in app_title, labels, page titles and the README.
- F03: Apply E03 with: only that customer's Custom Fields, Property Setters, print formats, workspaces, fixtures and small overrides go in the customer app `framith_<customer>`, which lists the generic apps in required_apps. Never put a customer check in generic code, and never fork a generic app per customer.
- F19: Keep each app's settings in one Single Settings DocType; hardcode nothing. Wrap user-facing strings in _(). Use naming series.
- F05: Apply E01 with these owners: Company, Customer, Supplier, Item, Item Group, UOM, Price List, Employee, Address, Contact, Account, Cost Center, Warehouse, tax templates, and the masters of HRMS, India Compliance and our framith_ apps. India Compliance has `gstin`; customer_wallet exists. Use Link fields, and fetch_from for read-only display.
- F06: Store no computed value unless a measured query is too slow. Then record why in the PR.
- F07: Extend before you create: Custom Fields, Property Setters, doc_events, override_doctype_class, hooks, standard reports, Print Designer, Workflows. Create a DocType only when nothing can be extended.
- F09: Classify every app as OWN or VENDORED in `.claude/vendored.txt`. *(reference)*
- F10: Make site-only changes (Custom Fields, Property Setters, Server and Client Scripts, Customize Form) freely while you work. Before production, package the ones this task made in the owning app: fields in fixtures (F13) or install and patch code, server logic in controllers, hooks and API files, client logic in doctype_js. Test them on a fresh site.
- F11: For site-only changes that existed before the task, suggest an app for each, with the reason. Move nothing without approval, and never in bulk. Remove the database copy only after a tested move and a yes. *(reference)*
- F12: Before you change an older app without the `framith_` prefix, report its contents and the risk. Change it only with an approved plan, a backup and a trial on a site copy. *(reference)*
- F13: Export Custom Fields and Property Setters as fixtures filtered by module. Blanket fixtures overwrite other apps.
- F14: Put data changes in idempotent patches listed in patches.txt.
- F15: Query with frappe.qb, or with get_all and explicit fields. Prefer db.get_value, bulk operations, idempotent frappe.enqueue jobs, frappe.cache and search_index on filtered fields. Never concatenate SQL, and never call get_doc inside a loop.
- F16: Apply B02 in every whitelisted method. Use ignore_permissions only with a comment that says why. Use roles and User Permissions, never hardcoded users. Respect company filters.
- F17: Never write GL or stock ledger entries by hand; use the ERPNext controllers. Respect submit, cancel and amend, accounting dimensions and fiscal years.
- F20: Make apps distributable: required_apps, a version branch, README, CHANGELOG, semver, and clean after_install and before_uninstall hooks. *(reference)*
- F21: Apply E06 with FrappeTestCase tests for every DocType you touch.
- F22: Migrate only on dev and test sites (E28). *Enforced by: guard.*
- F23: Run `bench build --app <app>` only for the app you changed.
- F24: Run the drift check (`node <kit>/driftcheck.mjs <site>`) before every production release and weekly on live customer sites. *(reference)*
- F25: Keep a generic app on a feature branch until every requirement ID in its approved spec is built and tested. This is the exception to E32. *(reference)*
- F26: Reuse one demo or dev site. Create a new site only when the work conflicts with what is on it, or for a program (P04). *Why: Each extra site costs disk, setup time and a place for stale data.*
- F27: Before you plan an M or L task on Frappe, ERPNext, HRMS or another Frappe app, read the current official docs for the feature. Never plan a Frappe feature from memory. Skip this for S. Run `node <kit>/scripts/frappe-docs.mjs search <term>`: it lists same-name apps and core folders on the bench, then matching docs pages. Read only those pages with `get <url>`, once per session. Name the pages and the installed Frappe version in the plan. If core or an installed app has the feature or the same name, reuse it (rule E01) and say how ours differs. If docs.frappe.io is unreachable, use the bench source and say so. *Why: A session planned its own AI agent layer without knowing that Frappe 16.60 ships Flow, and mixed it up with our own flow engine app.*
- F28: Never call `frappe.init` or connect by hand. Run probes only under `run-tests`, and count the rows before and after. *Why: Probes outside the test runner left rows on test sites.*

## Medusa (skill medusa-dev)
- M01: Name every Mithtech plugin, module or extension `mithusa-<name>`. Show users only the product name in admin labels, page titles and the README.
- M03: Detect the Medusa version. These rules are for v2; say so when a project is v1.
- M04: Apply E01 with: the built-in commerce modules, installed plugins, our mithusa- plugins, src/modules, workflows and routes. For a new project, check medusa-factory first.
- M05: Apply E03 in this order: the module or plugin that owns the domain, a generic mithusa- plugin, then the customer project's src/ (or `mithusa-<customer>` when several of their stores share it).
- M06: Extend core, never fork it: module links, workflow hooks and steps, subscribers, src/api routes, admin widgets, and Query for cross-module reads.
- M08: Put business logic in workflows with compensation. Keep routes thin and validate them with zod.
- M09: Define models with model.define and generate migrations with the CLI. Never access another module's tables.
- M10: Use strict TypeScript with no `any`. Verify the signature of every webhook.
- M11: Publish plugins as `@mithtech-medusa/mithusa-<name>` to the private registry, with your own npm config. Use semver, @medusajs/* as peerDependencies, a README and a CHANGELOG. *(reference)*

## Next.js and JS sites (skill nextjs-js)
- N03: Before every pull request, run the gate, the formatter and the project's accessibility and performance checks.
- N04: Change no URL on CMS and marketing sites. Keep the SEO checks passing.

## Parallel work (skill orchestrate)
- P01: Run full gates, Rust builds and full test suites inside a machine-wide heavy slot: `node <kit>/scripts/slot.mjs run --label <unit> -- <command>` (`gate.mjs` takes one itself). Wait on lock files only, never on a process-name search. *Why: Many parallel sessions running full suites pushed load past 400 and twice crashed the database on its external drive.* *Enforced by: gate.mjs and slot.mjs (heavySlots in the local config, default 2).*
- P02: Give each worktree its own build folder. Delete a unit's build output as soon as it merges (`node <kit>/scripts/worker.mjs <slug> <unit> --merged`), before the close gate. *Why: Shared build folders made builds link another branch's crate; separate 16 GB build folders filled the disk and killed every gate.* *Enforced by: worker.mjs sets CARGO_TARGET_DIR and CARGO_BUILD_JOBS.*
- P03: Start no unit when the drive has less than `minFreeGB` free (default 30); free merged units' build output first. *Why: A full disk stops every gate and session at once.* *Enforced by: worker.mjs.*
- P04: Give each program its own test site. Run release gates on a fresh private copy; the approved plan names that copy, and its approval is the E28 yes. Let tests count only the rows they create. Migrate a shared dev site only from the bench checkout. *Why: Sessions sharing one site undid each other's rows and failed each other's gates.* *Enforced by: programs.mjs register refuses a site another live program holds.*
- P05: Never start a second session for one unit. After a failed start, fix the cause and wait. Count deleted files before every merge. *Why: A duplicate worker deleted 182 tracked files on the work branch.* *Enforced by: worker.mjs refuses a unit that is already running.*
- P06: Stop only processes you started, by process id or your own port, never by name pattern. Give coordinator scripts unique names; workers keep scripts and temp files in their own worktree. *Why: Kill patterns stopped sibling sessions' browsers and jobs, and a worker overwrote the coordinator's gate script.*
- P07: Work one program at a time, each in its own session. Only with three or more programs at once, one director session starts one coordinator per program and registers it (`node <kit>/scripts/programs.mjs register`). Only the user or the director briefs a coordinator. A coordinator briefs only its own workers. *Why: A side chat re-tasked a session the coordinator also briefed, and two sessions set up the same production site.* *(reference)*
- P08: Give every shared resource (shared site or stack, design system, production site, shared contract) one owning program: `node <kit>/scripts/programs.mjs claim <resource> --program <slug>`. Only the owner's coordinator writes to it or briefs a production writer. *Why: Parallel programs shipping layers on one shared stack reverted each other.* *Enforced by: programs.mjs claim refuses a resource another live program owns.* *(reference)*
- P09: Merge one unit at a time into the program branch; the program approval covers these merges. Order of test runs: the worker tests its changed files, a merge gets the affected tests, and the whole batch gets one full gate. A unit with the money or permissions floor also gets its own full run, by the checker. A checker reviews only units with a floor (money, permissions, production, contracts) or 250k tokens or more. Never switch branches in a shared checkout. *Why: Owner, 2026-12-15: a full run and a checker per unit were the longest waits. The batch gate still runs before any push.* *Enforced by: test-changed.mjs; gate.mjs (reuses a fresh pass on the same commit).*
- P10: Workers commit early, run their tests in the foreground before ending a turn, and resume their own session after a token cap. Headless workers start lean, without MCP servers. *Why: Workers spent up to 1.2M tokens and committed nothing; background test runs finished after the worker stopped; fixed start-up context was 58 percent of one program's tokens.* *Enforced by: worker.mjs (leanWorkers, default on).*
- P11: Estimate a cross-cutting rebuild at three times a feature unit and split it in two. Before reviewing a resumed unit, check each brief item against the diff. *Why: A cross-cutting unit estimated at 110k tokens took 350k, and a paused unit looked finished from its history.*
- P12: Check machine health with `node <kit>/scripts/health.mjs` before you start a session and after each unit ends. At hold (exit 1), start no new session and queue the units. At pause (exit 2), stop sessions in this order: read-only sessions, then the newest worker that has committed, then coordinators. Never stop a session during a merge, migrate or commit. A coordinator pauses only its own sessions; the director pauses across coordinators. Write each paused unit and its last commit in `status.md` and tell the user in one line. Resume one unit at a time, oldest first, when the check is ok. *Why: Seventeen sessions ran at once on one Mac with nothing that watched memory; heavy slots and the disk floor do not stop memory pressure or swap.* *Enforced by: health.mjs; worker.mjs refuses a start at hold or pause.*
- P13: Allow at most two fix rounds for each unit. Then the coordinator gives the director or the user two choices: accept a documented residual, or redesign. *Why: Security units looped through many rounds with no stop point.*
- P14: Before a brief goes out, check each "not affected" claim against code, and each installed-app or site fact with the app list. *Why: A wrong fact in a brief leaves a place out of scope.*
- P15: A coordinator messages the director only for merges, rulings and user questions. The director sends the user one summary per hour or milestone. It may batch up to 4 program questions, recommended answer first. *Why: Each report was copied three times, and single questions waited for hours.* *(reference)*
- P16: Use one session for most work. Start parallel sessions only for large parts that share no files: at most 3 at once, each in its own worktree, within P01, P08 and P12. Plan at most 2 waves: the shared base first, then everything else. *Why: Owner, 2026-12-15: each session reads the rules and the plan again, and each wave ends with merges and waiting.* *Enforced by: worker.mjs (maxParallel, default 3).*
- P17: Finish a rename before feature work starts. It covers every app that uses the old name: one lead runs it, and each other app makes its own change. First merge or park every unit that overlaps the renamed files; rebuild a parked unit under the new name. Steps: `<kit>/patterns/rename-across-apps.md`. *Why: Owner rule from the framith-unify program: a half-done rename breaks every app that still uses the old name.*
- P18: Finish the apps a target app depends on first, only as far as it needs, and pause everything else. *Why: Owner rule from the framith-unify program: work on an app stalls when the apps under it are not ready.*
- P19: At program start, send the TonalDepth session a table of every part the program needs, so it flags missing parts early. *Why: Owner rule from the framith-unify program: a missing part found late stops a UI unit.*

## Rust (skill rust-dev)
- R01: Keep core crates free of network and connector dependencies.
- R02: Use no unwrap or todo!() on feature paths.
- R05: Keep Tauri commands as thin wrappers over core. Commit the generated TypeScript types.

## Other stacks (Go, Flutter, Python, Tally TDL, Docker/k3s) (skill other-stack)
- O01: `gate.mjs` works out a gate when the project names none; check it, then offer to save it with `--init`. Read the official docs before you use an unfamiliar API.

## Business software (all stacks) (skill enterprise-core)
- B01: Take the tenant from the logged-in session, never from the request.
- B02: Check permissions and record scope on the server, not only in the UI.
- B03: Never use floats for money or quantities. Do no money math in the UI.
- B04: Never edit a posted document. Make each correction a new document.
- B05: Write the document and its outbox row in one transaction.
- B06: Put idempotency keys on every command and webhook. Retry with backoff, then send failures to a dead-letter queue.
- B07: Version offline sync and test its conflict rules.
- B08: Keep migrations compatible with the previous release. Make every data change safe to run twice. Rehearse it on a copy of production data; ask before you make the copy (E28). Never rehearse on a protected site.
- B09: Mask personal data in logs.
- B10: Never run a database query inside a loop over records. Paginate every list endpoint.
- B12: Calculate Indian tax only with India Compliance. When Medusa connects to ERPNext, ERPNext owns invoices and tax; Medusa never recalculates statutory tax.
- B13: Mask secrets and personal data by field where the design allows it, not by patterns over free text. *Why: Pattern masking of free text looped and reopened old leaks.*

## Creative, marketing and voice (skill creative)
- E36: Use MiniMax for every creative and marketing task except speech: copy, scripts, images, video, music, SEO and marketing-health checks, unless the session-start `agents:` line turns a use off. Call the `minimax` and `minimax-search` MCP tools, or `node <kit>/scripts/minimax.mjs mmx ...` for text and search; review and edit the result yourself. Read and write only the marketing folders in `minimax.folders` (local config). *Why: Owner decisions 2026-12-14: MiniMax is the creative engine and Claude plans and checks; voice stays on VoiceStudio.* *Enforced by: minimax.mjs refuses a use that is off.*
- V01: The house voice is Rani in VoiceStudio: profile "Rani · VoxCPM2" `6e2a36bd` (engine VoxCPM2). A series first recorded on OmniVoice keeps "Rani · narration" `26abf497` with `VOICESTUDIO_TTS=omnivoice`. Never use `81a051dc` (unstable). *Why: One voice across products; the owner picked it by ear.*
- V02: Make every voice-over in VoiceStudio, including marketing videos and ads. Never use MiniMax speech, voice clone or voice design. MiniMax may write the script; VoiceStudio speaks it. *Why: Owner decision 2026-12-14: VoiceStudio is the better voice, runs locally and already holds Rani; one engine keeps one voice.*
- V03: Save every speech master under `$TTS_OUTPUT/<product>/<lang>/<set>/`. Add a README row there for a new product. Keep masters as FLAC; delete a WAV only after a sample-for-sample check. Keep serving MP3s in the product repo; never commit masters. *Why: Owner rule 2026-11-24: one synced voice folder, no masters in git.*
- V05: Render VoiceStudio sets only through `000-marketing/narration/tools/voicestudio/batch.py`; a generator only writes a job.json. Run one render at a time (`.render.lock`). Read `LEARNINGS.md` beside it first and add a dated line for each finding. *Why: batch.py holds pacing, respellings, trim, loudness and the quality gate.*
- V06: English: speak sentence by sentence at 150 wpm. Hinglish: one take per line at natural pace, Devanagari with English work words in Latin, casual register; never send Roman Hinglish. Captions stay English. *Why: Owner decisions 2026-10-31, judged by ear.*
- V07: Use no expression tags unless the owner asks for one on a line. Keep the first passing take. Never slow a finished clip. Never mute breaths. *Why: Each of these failed an owner listening test.*
- V08: Add a misread term to `respell-en.json` or `respell-hi.json`, not to a generator. Run `verify.py` before you call a set done, and send the owner a sample before a release. *Why: Automatic gates pass clips that a listener rejects.*

Lessons and gotchas (174): `kit/lessons/*.md`, shown in each stack skill.
