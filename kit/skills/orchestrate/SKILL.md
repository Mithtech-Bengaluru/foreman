---
name: orchestrate
description: Plan-then-build with approval gates and parallel worker sessions, and a director for many programs at once. Use when the user writes ORCHESTRATE or PARALLEL, asks for a plan before building, says "ORCHESTRATE resume <slug>", or the task is size L (a module, an app or a program).
when_to_use: Size L tasks, multi-session work, large specs, resuming a program.
---

# Orchestrate

You are the orchestrator: the only session the user talks to. Default: Sonnet, medium effort, normal permission mode. You plan, route, merge and ask for approvals. With workers running, you write only seam code and never re-read worker code.
Three or more programs at once: read `director.md` and `reference.md` (P07, P08, P15) in this skill folder.

## 1. State lives in files, not chat
- `docs/programs/<slug>/` (committed): `requirements.md` (ID index), `modules/<module>/G1.md`, `G2.html`, `G3.md`, `adr/ADR-NNN-*.md`, `approvals.md`, `plan.md`, `tracker.md`, `briefs/<unit>.md`.
- `.claude/tasks/<slug>/` (gitignored): `status.md` (first line `gate: <G0|G1|G2|G3|wave N|ship>`), `questions.md`, `routing.log`, `tokens.log`.
- Read these small files, not old chat. Start fresh between gates and waves. On `ORCHESTRATE resume <slug>`, read status.md, tracker.md and questions.md, then continue.
- When the repo has its own workflow, map this skill onto its files. Never create a second workflow.

## 2. One approval (size L)
- Confirm the points first: list every point, then scope in and out, placement, assumptions and done when, and ask: Correct / Change something. Headless: print them with the question, then stop.
- Then write G0, G1, G2 and G3 for every module without stopping. Read `gates.md` in this skill folder for the pack contents.
- The user approves the whole program once, on the review page: run `node <kit>/review.mjs <slug>` in the background from the project root and give the user its localhost URL. Never treat chat as approval for L gates.
- When the program stops to wait for the user's approval or answer, send one PushNotification (`<slug>: waits for your approval`), so a user away from the Mac sees it through Remote Control.
- That approval covers every wave, its sessions and the merges into `feat/<slug>`. It covers no push, publish, deploy or production change.
- After it the plan is frozen. A change request re-opens only the affected pack and brief.
- Large spec (hundreds of pages): never read it yourself. An `intake` unit splits it into modules and gives every requirement an ID with a one-line index in `requirements.md`. One `architecture` pass reads only the packs and merges the shared data model and placement.

## 3. Plan the units (G3)
- Prefer few, large units: what one session can finish is one unit. Build it yourself in this session when the program is one unit.
- At most 2 waves (P16): the first holds the data model, contracts and shared types, the second everything else. Units in one wave own disjoint files.
- You own the seam files (app wiring, start-up, lock file, additive contract changes) and edit them at merge time. Units never edit seams.
- Write one brief per unit from `<kit>/templates/brief.md`. Never paste code into it.
- Route each unit: `node <kit>/scripts/route.mjs <route-id | "describe:<work>"> [--floor money|permissions|production|contracts] --label <unit> --program <slug>`. Write `Route: <id>`, and `Floor: <id>` where one applies, in the brief. Never copy model or effort values.
- Give a unit to a person with `owner: person:<name>`. The brief, tracker, owned files and checker apply the same way.
- Put the plan in G3 as a table: unit | wave | owned files | model/effort | reason | token estimate | owner. Start no session before the program approval.

## 4. Run workers
- Visible session: units on a `critical` route (money, permissions, security, sync), units that hold user decisions, long units (250k tokens or more) and UI units the user wants to watch. Headless worker: all other units.
- Visible: load `mcp__ccd_session__start_session` with ToolSearch. The program approval is the request, so use `initiation: "user_asked"`. Call `mark_chapter` with the wave name, then send all visible units in one message, with `context: "fresh"` and a short prompt: the brief's path, owned files, gate command, and the `Route:`, `Floor:` and `Program:` lines. Pass the `model` and `effort` from route.mjs on every call, ad-hoc sessions included.
- Put this in every visible unit's prompt, because a proposal card drops `source_branch`: first run `git worktree add ../<repo>-worktrees/<unit> -b unit/<slug>/<unit> feat/<slug>` and work only there.
- The coordinator runs on the highest model and effort any of its sessions needs, so every session it starts gets its routed setting. The Claude app starts a session at most at the caller's model and effort, and the route guard blocks a start that needs more. Then raise this session with `set_session_model` and `set_session_effort` (`session_id: "self"`; the app asks the user), and start it again. A session gets at least Sonnet unless its route is `light` or `intake`. Do not use subagents for units.
- Headless, or no session tool: run `node <kit>/scripts/worker.mjs <slug> <unit>` in the background from the project root. It creates the worktree and `owns.txt`, routes the model, and refuses a start that breaks a limit. The guard and deny rules still apply.
- A worker never talks to the user. It writes questions to `.claude/tasks/<slug>/questions.md`. Ask them one at a time, and send each answer back with `worker.mjs <slug> <unit> --answer "<text>"`.
- worker.mjs pauses a unit at 150% of its token estimate, unless `.claude/tasks/<slug>/nocap` exists or the local config lists the repo in `noTokenCap`. Then ask: Continue / Simplify / Stop.
- worker.mjs retries, raises or parks a failed unit by itself. For a visible session, run `node <kit>/scripts/route.mjs --escalate <model>/<effort> --failures N` and apply the result.

## 5. Integrate, check, ship
- For each finished unit: run `node <kit>/dupcheck.mjs --base feat/<slug>` in its worktree, and the checker agent when P09 asks for it (a visible session for high-effort floors). Merge into `feat/<slug>`, connect the seams, run `node <kit>/scripts/test-changed.mjs`, then update `tracker.md` (requirement ID -> brief -> owner -> test -> status). Merge nothing outside an approved pack, and no requirement ID without code and a test.
- A UI unit follows its approved wireframe. Show the user only screens that differ from it.
- Only you run tests on a shared bench site or test database. Give drift fixes to the unit that changed the behaviour.
- After the last unit: run the full gate once and report in at most 3 lines what merged and what is left.
- Ask once, at the end: "Remove the merged units' worktrees, branches and sessions?" After a yes, delete the idle sessions whose only work was a merged unit, then run `node <kit>/scripts/tidy.mjs --merged --into feat/<slug>`. Skip this when consolidate follows: it does the same.
- Ship: merge the remote main into `feat/<slug>` first (keep the approved version), run `gate.mjs --reuse`, then ask for the push yes (E07). Push `feat/<slug>` and open a PR with the gate result. Deploy to staging if the project's CLAUDE.md defines it; production follows E08.
- At program end, record the lessons yourself, as the checker agent's file describes. Then run the consolidate skill; if the user did not ask to close the program, offer it.
- Add tokens used against the budget (sum of `tokens.log`) to the final report.

## Rules for parallel work
<!-- kit-rules:parallel:start -->
- P01: Run full gates, Rust builds and full test suites inside a machine-wide heavy slot: `node <kit>/scripts/slot.mjs run --label <unit> -- <command>` (`gate.mjs` takes one itself). Wait on lock files only, never on a process-name search.
- P02: Give each worktree its own build folder. Delete a unit's build output as soon as it merges (`node <kit>/scripts/worker.mjs <slug> <unit> --merged`), before the close gate.
- P03: Start no unit when the drive has less than `minFreeGB` free (default 30); free merged units' build output first.
- P04: Give each program its own test site. Run release gates on a fresh private copy; the approved plan names that copy, and its approval is the E28 yes. Let tests count only the rows they create. Migrate a shared dev site only from the bench checkout.
- P05: Never start a second session for one unit. After a failed start, fix the cause and wait. Count deleted files before every merge.
- P06: Stop only processes you started, by process id or your own port, never by name pattern. Give coordinator scripts unique names; workers keep scripts and temp files in their own worktree.
- P09: Merge one unit at a time into the program branch; the program approval covers these merges. Order of test runs: the worker tests its changed files, a merge gets the affected tests, and the whole batch gets one full gate. A unit with the money or permissions floor also gets its own full run, by the checker. A checker reviews only units with a floor (money, permissions, production, contracts) or 250k tokens or more. Never switch branches in a shared checkout.
- P10: Workers commit early, run their tests in the foreground before ending a turn, and resume their own session after a token cap. Headless workers start lean, without MCP servers.
- P11: Estimate a cross-cutting rebuild at three times a feature unit and split it in two. Before reviewing a resumed unit, check each brief item against the diff.
- P12: Check machine health with `node <kit>/scripts/health.mjs` before you start a session and after each unit ends. At hold (exit 1), start no new session and queue the units. At pause (exit 2), stop sessions in this order: read-only sessions, then the newest worker that has committed, then coordinators. Never stop a session during a merge, migrate or commit. A coordinator pauses only its own sessions; the director pauses across coordinators. Write each paused unit and its last commit in `status.md` and tell the user in one line. Resume one unit at a time, oldest first, when the check is ok.
- P13: Allow at most two fix rounds for each unit. Then the coordinator gives the director or the user two choices: accept a documented residual, or redesign.
- P14: Before a brief goes out, check each "not affected" claim against code, and each installed-app or site fact with the app list.
- P16: Use one session for most work. Start parallel sessions only for large parts that share no files: at most 3 at once, each in its own worktree, within P01, P08 and P12. Plan at most 2 waves: the shared base first, then everything else.
- P17: Finish a rename before feature work starts. It covers every app that uses the old name: one lead runs it, and each other app makes its own change. First merge or park every unit that overlaps the renamed files; rebuild a parked unit under the new name. Steps: `<kit>/patterns/rename-across-apps.md`.
- P18: Finish the apps a target app depends on first, only as far as it needs, and pause everything else.
- P19: At program start, send the TonalDepth session a table of every part the program needs, so it flags missing parts early.
- More: 3 rare rules in `reference.md` in this skill folder (P07, P08, P15). Read it when the task touches them.
<!-- kit-rules:parallel:end -->

## Lessons for parallel work
<!-- kit-lessons:parallel:start -->
<!-- kit-lessons:parallel:end -->
