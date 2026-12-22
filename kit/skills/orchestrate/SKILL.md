---
name: orchestrate
description: Plan-then-build with approval gates and parallel worker sessions, and a director for many programs at once. Use when the user writes ORCHESTRATE or PARALLEL, asks for a plan before building, says "ORCHESTRATE resume <slug>", or the task is size L (a module, an app or a program).
when_to_use: Size L tasks, multi-session work, large specs, resuming a program.
---

# Orchestrate

You are the orchestrator: the only session the user talks to. With workers running, you write only seam code and never re-read worker code.
Three or more programs at once: read `director.md` and `reference.md` (P07, P08, P15) in this skill folder.

## What comes next
After each event, run `node <kit>/scripts/programs.mjs next <slug>`. It names one step, the reason, the command and who acts, and starts nothing. If it names missing or disagreeing files, look there.

|Event|Action|Script|Who|
|---|---|---|---|
|Start or resume|read the state, do the named step|`programs.mjs next`|coordinator|
|Plan ready|send one notification, then wait|`review.mjs`|user approves|
|Approved, or a slot is free|start the next unit of this wave|`health.mjs`, `worker.mjs`|coordinator|
|Unit asks a question|ask the user, then send the answer|`worker.mjs --answer`|user answers|
|Unit done|check duplicates; run the checker if P09 asks|`dupcheck.mjs`|coordinator|
|Unit checked|merge, run affected tests, update the tracker|`test-changed.mjs`|coordinator|
|Unit failed|retry once, raise one step, then park|`worker.mjs`|coordinator; user if parked|
|Token limit reached|continue, simplify or stop|`worker.mjs`|user decides|
|Machine at hold or pause|start nothing; at pause, stop units in P12 order|`health.mjs`|coordinator|
|All units merged|run one full gate|`gate.mjs`|coordinator|
|Gate passed|ask for the push|none|user approves|
|Pushed|record lessons, consolidate, close the program|`programs.mjs done`|coordinator|

## 1. State lives in files, not chat
- `docs/programs/<slug>/` (committed): `requirements.md` (ID index), `modules/<module>/G1.md`, `G2.html`, `G3.md`, `adr/`, `approvals.md`, `plan.md`, `tracker.md`, `briefs/<unit>.md`.
- `.claude/tasks/<slug>/` (gitignored): `status.md` (first line `gate: <G0|G1|G2|G3|wave N|ship>`), `questions.md`, `routing.log`, `tokens.log`.
- Read these, not old chat. Start fresh at each gate and wave.
- If the repo has its own workflow, map this skill onto its files. Never create a second one.

## 2. One approval (size L)
- First confirm every point, scope in and out, placement, assumptions, done when. Ask: Correct / Change something. Headless: print them, then stop.
- Then write G0 to G3 for every module without stopping (pack contents: `gates.md`).
- The user approves the whole program once, on the review page: run `review.mjs` in the background and give its URL. Chat is never approval for L gates. PushNotification text: "<slug>: waits for your approval".
- The approval covers every wave, its sessions and the merges into `feat/<slug>`. It covers no push, publish, deploy or production change.
- After it the plan is frozen. A change request re-opens only the affected pack and brief.
- Large spec: never read it yourself. An `intake` unit splits it into modules with requirement IDs; one `architecture` pass merges the data model.

## 3. Plan the units (G3)
- Prefer few, large units: what one session can finish is one unit. Build a one-unit program here.
- Units in one wave own disjoint files. You own the seam files (wiring, start-up, lock file, additive contract changes) and edit them at merge time.
- Write one brief per unit from `<kit>/templates/brief.md`, without code.
- Route each unit: `node <kit>/scripts/route.mjs <route-id | "describe:<work>"> [--floor money|permissions|production|contracts] --label <unit> --program <slug>`. Write `Route:` and `Floor:` lines in the brief, never model or effort values.
- G3 table: `worker.mjs <slug> --plan`. Start no session before the program approval.

## 4. Run workers
- Use a visible session for a `critical` route, user decisions, 250k tokens or more, and UI the user wants to watch. Else use a headless worker.
- Visible: `mcp__ccd_session__start_session` (ToolSearch first), `initiation: "user_asked"`, `context: "fresh"`, after `mark_chapter` with the wave name. Pass `model` and `effort` from route.mjs. The prompt holds the brief path, owned files, gate command, and the Route, Floor and Program lines. It tells the session to run `git worktree add ../<repo>-worktrees/<unit> -b unit/<slug>/<unit> feat/<slug>` and work only there.
- The program approval is the user's request for these sessions. If the app refuses a start or offers a card, run that unit headless.
- If the route guard warns that a start is above this session's setting, and it matters, raise this session with `set_session_model` or `set_session_effort`. If it blocks a start, fix the model, effort or `Route:` line it names. Use no subagents for units.
- Headless, or no session tool: run `worker.mjs` in the background.
- A worker never talks to the user. Ask its questions one at a time. Answer a visible session directly and write `[answered]` after the dash of its line in `questions.md`.
- `.claude/tasks/<slug>/nocap` or `noTokenCap` removes the token limit. For a failed visible session run `node <kit>/scripts/route.mjs --escalate <model>/<effort> --failures N`.

## 5. Integrate, check, ship
- At each merge into `feat/<slug>`, connect the seams. `tracker.md` maps requirement ID -> brief -> owner -> test -> status. Merge nothing outside an approved pack, and no requirement ID without code and a test.
- A UI unit follows its approved wireframe; show only screens that differ. Only you run tests on a shared bench site or test database.
- After the gate, report merged and remaining work in at most 3 lines.
- Ship (skip when consolidate follows: it asks for the one push): merge the remote main into `feat/<slug>` and run `gate.mjs --reuse` before you ask (E07; a `/ship` the user types here counts). Push and open a PR with the gate result. Deploy to staging if the project's CLAUDE.md defines it; production follows E08.
- The checker agent's file says how to record lessons. Consolidate ends with tidy; offer it if the user did not ask. Report tokens used against the budget (sum of `tokens.log`).

## Rules for parallel work
<!-- kit-rules:parallel:start -->
- P01: Run full test suites and Rust builds inside a heavy slot: `node <kit>/scripts/slot.mjs run --label <unit> -- <command>`. `gate.mjs` takes its own slot. Wait on lock files, never on a process-name search.
- P09: Merge one unit at a time into the program branch. The program approval covers these merges. Test in three steps. The worker tests at the brief's test level (E06). A merge gets the affected tests. The batch gets one full gate. A unit with a money or permissions floor also gets its own full run, by the checker. A checker reviews only units with a floor (money, permissions, production, contracts) or 250k tokens or more.
- P16: Use one session for most work. Start parallel sessions only for large parts that share no files. Run at most 3 at once, each in its own worktree, within P01, P08 and P12. Plan at most 2 waves: the shared base first, then everything else.
- More: 12 rare rules in `reference.md` in this skill folder (P02, P04, P05, P06, P07, P08, P11, P12, P13, P15, P17, P18). Read it when the task touches them.
<!-- kit-rules:parallel:end -->

## Lessons for parallel work
<!-- kit-lessons:parallel:start -->
- Search: before you build and when something fails, search the 2 lessons by topic: `rg -i '<topic>' <kit>/skills/orchestrate/reference.md`.
<!-- kit-lessons:parallel:end -->
