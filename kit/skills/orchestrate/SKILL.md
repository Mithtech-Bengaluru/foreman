---
name: orchestrate
description: Plan-then-build with approval gates and parallel worker sessions, and a director for many programs at once. Use when the user writes ORCHESTRATE or PARALLEL, asks for a plan before building, says "ORCHESTRATE resume <slug>", or the task is size L (a module, an app or a program).
when_to_use: Size L tasks, multi-session work, large specs, resuming a program.
---

# Orchestrate

You are the orchestrator: the only session the user talks to. You plan, route, merge and ask for approvals. With workers running, you write only seam code and never re-read worker code.
Three or more programs at once: read `director.md` and `reference.md` (P07, P08, P15) in this skill folder.

## 1. State lives in files, not chat
- `docs/programs/<slug>/` (committed): `requirements.md` (ID index), `modules/<module>/G1.md`, `G2.html`, `G3.md`, `adr/`, `approvals.md`, `plan.md`, `tracker.md`, `briefs/<unit>.md`.
- `.claude/tasks/<slug>/` (gitignored): `status.md` (first line `gate: <G0|G1|G2|G3|wave N|ship>`), `questions.md`, `routing.log`, `tokens.log`.
- Read these files, not old chat. Start fresh at each gate and wave. On `ORCHESTRATE resume <slug>`, read status.md, tracker.md and questions.md, then continue.
- If the repo has its own workflow, map this skill onto its files. Never create a second one.

## 2. One approval (size L)
- First confirm the points: every point, scope in and out, placement, assumptions, done when. Ask: Correct / Change something. Headless: print them, then stop.
- Then write G0 to G3 for every module without stopping (pack contents: `gates.md`).
- The user approves the whole program once, on the review page: run `node <kit>/review.mjs <slug>` in the background from the project root and give the localhost URL. Chat is never approval for L gates.
- While waiting, send one PushNotification: "<slug>: waits for your approval".
- The approval covers every wave, its sessions and the merges into `feat/<slug>`. It covers no push, publish, deploy or production change.
- After it the plan is frozen. A change request re-opens only the affected pack and brief.
- Large spec: never read it yourself. An `intake` unit splits it into modules with requirement IDs; one `architecture` pass merges the data model.

## 3. Plan the units (G3)
- Prefer few, large units: what one session can finish is one unit. A one-unit program is built here.
- Units in one wave own disjoint files. You own the seam files (wiring, start-up, lock file, additive contract changes) and edit them at merge time.
- Write one brief per unit from `<kit>/templates/brief.md`, with no code in it.
- Route each unit: `node <kit>/scripts/route.mjs <route-id | "describe:<work>"> [--floor money|permissions|production|contracts] --label <unit> --program <slug>`. Write `Route:` and `Floor:` lines in the brief; never copy model or effort values.
- G3 table: unit | wave | owned files | model/effort | reason | token estimate | owner. Start no session before the program approval.

## 4. Run workers
- Use a visible session for a `critical` route (money, permissions, security, sync), for user decisions, for 250k tokens or more, and for UI the user wants to watch. Use a headless worker for the rest.
- Visible: `mcp__ccd_session__start_session` (ToolSearch first), `initiation: "user_asked"`, `context: "fresh"`, after `mark_chapter` with the wave name. Pass `model` and `effort` from route.mjs. The prompt holds the brief path, owned files, gate command, and the Route, Floor and Program lines, and tells the session to run `git worktree add ../<repo>-worktrees/<unit> -b unit/<slug>/<unit> feat/<slug>` and work only there.
- The program approval is the user's request for these sessions (`user_asked`). If the app refuses a start or offers a card instead, run that unit headless.
- If the route guard warns that a start is above this session's setting and the setting matters, raise this session with `set_session_model` or `set_session_effort`. If it blocks a start, fix the model, effort or `Route:` line it names. Use no subagents for units.
- Headless, or no session tool: run `node <kit>/scripts/worker.mjs <slug> <unit>` in the background from the project root. It makes the worktree and `owns.txt`, routes the model and refuses a start that breaks a limit.
- A worker never talks to the user. It writes questions to `.claude/tasks/<slug>/questions.md`. Ask them one at a time and send each answer with `worker.mjs <slug> <unit> --answer "<text>"`.
- worker.mjs pauses a unit at 150% of its token estimate (`.claude/tasks/<slug>/nocap` or `noTokenCap` turns this off). Ask: Continue / Simplify / Stop. For a failed visible session run `node <kit>/scripts/route.mjs --escalate <model>/<effort> --failures N`.

## 5. Integrate, check, ship
- For each finished unit: run `node <kit>/dupcheck.mjs --base feat/<slug>` in its worktree, and the checker agent when P09 asks. Merge into `feat/<slug>`, connect the seams, run `node <kit>/scripts/test-changed.mjs`, then update `tracker.md` (requirement ID -> brief -> owner -> test -> status). Merge nothing outside an approved pack, and no requirement ID without code and a test.
- A UI unit follows its approved wireframe; show only screens that differ. Only you run tests on a shared bench site or test database.
- After the last unit, run the full gate once and report in at most 3 lines what merged and what remains.
- Ship (when consolidate follows, skip this step: consolidate asks for the one push): merge the remote main into `feat/<slug>`, run `gate.mjs --reuse`, then ask for the push yes (E07; a `/ship` the user types in this chat counts). Push and open a PR with the gate result. Deploy to staging if the project's CLAUDE.md defines it; production follows E08.
- At program end, record the lessons as the checker agent's file describes, then run the consolidate skill (it ends with tidy; offer it if the user did not ask). Add tokens used against the budget (sum of `tokens.log`) to the final report.

## Rules for parallel work
<!-- kit-rules:parallel:start -->
- P01: Run full test suites and Rust builds inside a heavy slot: `node <kit>/scripts/slot.mjs run --label <unit> -- <command>`. `gate.mjs` takes its own slot. Wait on lock files, never on a process-name search.
- P09: Merge one unit at a time into the program branch. The program approval covers these merges. Test in three steps. The worker tests its changed files. A merge gets the affected tests. The batch gets one full gate. A unit with a money or permissions floor also gets its own full run, by the checker. A checker reviews only units with a floor (money, permissions, production, contracts) or 250k tokens or more.
- P16: Use one session for most work. Start parallel sessions only for large parts that share no files. Run at most 3 at once, each in its own worktree, within P01, P08 and P12. Plan at most 2 waves: the shared base first, then everything else.
- More: 12 rare rules in `reference.md` in this skill folder (P02, P04, P05, P06, P07, P08, P11, P12, P13, P15, P17, P18). Read it when the task touches them.
<!-- kit-rules:parallel:end -->

## Lessons for parallel work
<!-- kit-lessons:parallel:start -->
- Search: before you build and when something fails, search the 2 lessons by topic: `rg -i '<topic>' <kit>/skills/orchestrate/reference.md`.
<!-- kit-lessons:parallel:end -->
