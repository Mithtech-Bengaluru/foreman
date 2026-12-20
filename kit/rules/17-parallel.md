# Parallel work
- group: parallel
- skill: orchestrate

## P01
Run full test suites and Rust builds inside a heavy slot: `node <kit>/scripts/slot.mjs run --label <unit> -- <command>`. `gate.mjs` takes its own slot. Wait on lock files, never on a process-name search.
- why: Many parallel sessions running full suites pushed load past 400 and twice crashed the database on its external drive.
- check: gate.mjs and slot.mjs (heavySlots in the local config, default 2)

## P02
Delete a unit's build output when it merges: `node <kit>/scripts/worker.mjs <slug> <unit> --merged`. Do this before the close gate.
- why: Shared build folders made builds link another branch's crate; separate 16 GB build folders filled the disk and killed every gate.
- check: worker.mjs sets CARGO_TARGET_DIR and CARGO_BUILD_JOBS
- ref: true

## P03
Start no unit when the drive has less than `minFreeGB` free (default 30); free merged units' build output first.
- why: A full disk stops every gate and session at once.
- check: worker.mjs
- ref: true

## P04
Give each program its own test site. Run release gates on a fresh private copy; the approved plan names it, and that approval is the E28 yes. Tests count only the rows they create. Migrate a shared dev site only from the bench checkout.
- why: Sessions sharing one site undid each other's rows and failed each other's gates.
- check: programs.mjs register refuses a site another live program holds
- ref: true

## P05
Count deleted files before every merge. After a failed start, fix the cause and wait.
- why: A duplicate worker deleted 182 tracked files on the work branch.
- check: worker.mjs refuses a unit that is already running
- ref: true

## P06
Stop only processes you started, by process id or your own port. Never kill by name pattern. Keep scripts and temp files in your own worktree.
- why: Kill patterns stopped sibling sessions' browsers and jobs, and a worker overwrote the coordinator's gate script.

## P07
Run one program per session. With three or more programs, one director session starts one coordinator per program and registers it: `node <kit>/scripts/programs.mjs register`. Only the user or the director briefs a coordinator. A coordinator briefs only its own workers.
- why: A side chat re-tasked a session the coordinator also briefed, and two sessions set up the same production site.
- ref: true

## P08
Give every shared resource (shared site or stack, design system, production site, shared contract) one owning program: `node <kit>/scripts/programs.mjs claim <resource> --program <slug>`. Only the owner's coordinator writes to it or briefs a production writer.
- why: Parallel programs shipping layers on one shared stack reverted each other.
- check: programs.mjs claim refuses a resource another live program owns
- ref: true

## P09
Merge one unit at a time into the program branch. The program approval covers these merges. Test in three steps: the worker tests its changed files, a merge gets the affected tests, and the batch gets one full gate. A unit with a money or permissions floor also gets its own full run, by the checker. A checker reviews only units with a floor (money, permissions, production, contracts) or 250k tokens or more. Never switch branches in a shared checkout.
- why: Owner, 2026-12-15: a full run and a checker per unit were the longest waits. The batch gate still runs before any push.
- check: test-changed.mjs; gate.mjs (reuses a fresh pass on the same commit)

## P10
Workers commit early, run their tests in the foreground before ending a turn, and resume their own session after a token cap. Headless workers start lean, without MCP servers.
- why: Workers spent up to 1.2M tokens and committed nothing; background test runs finished after the worker stopped; fixed start-up context was 58 percent of one program's tokens.
- check: worker.mjs (leanWorkers, default on)
- ref: true

## P11
Estimate a cross-cutting rebuild at three times a feature unit and split it in two. Before reviewing a resumed unit, check each brief item against the diff.
- why: A cross-cutting unit estimated at 110k tokens took 350k, and a paused unit looked finished from its history.
- ref: true

## P12
Run `node <kit>/scripts/health.mjs` before you start a session and after each unit ends. At hold (exit 1), start no session and queue the units. At pause (exit 2), follow the order it prints. Never stop a session during a merge, migrate or commit. A coordinator pauses only its own sessions; the director pauses across coordinators. Write each paused unit and its last commit in `status.md`. Resume one unit at a time, oldest first, when the check is ok.
- why: Seventeen sessions ran at once on one Mac with nothing that watched memory; heavy slots and the disk floor do not stop memory pressure or swap.
- check: health.mjs; worker.mjs refuses a start at hold or pause

## P13
Allow at most two fix rounds for each unit. Then the coordinator gives the director or the user two choices: accept a documented residual, or redesign.
- why: Security units looped through many rounds with no stop point.
- ref: true

## P15
A coordinator messages the director only for merges, rulings and user questions. The director sends the user one summary per hour or milestone. It may batch up to 4 program questions, recommended answer first.
- why: Each report was copied three times, and single questions waited for hours.
- ref: true

## P16
Use one session for most work. Start parallel sessions only for large parts that share no files. Run at most 3 at once, each in its own worktree, within P01, P08 and P12. Plan at most 2 waves: the shared base first, then everything else.
- why: Owner, 2026-12-15: each session reads the rules and the plan again, and each wave ends with merges and waiting.
- check: worker.mjs (maxParallel, default 3)

## P17
Finish a rename before feature work starts. One lead runs it; each other app makes its own change. Merge or park every unit that overlaps the renamed files first. Steps: `<kit>/patterns/rename-across-apps.md`.
- why: Owner rule from the framith-unify program: a half-done rename breaks every app that still uses the old name.
- ref: true

## P18
Finish the apps a target app depends on first, only as far as it needs, and pause everything else.
- why: Owner rule from the framith-unify program: work on an app stalls when the apps under it are not ready.
- ref: true
