# Parallel work
- group: parallel
- skill: orchestrate
- purpose: How several sessions share one project safely.

## P01
Run full test suites and Rust builds inside a heavy slot: `node <kit>/scripts/slot.mjs run --label <unit> -- <command>`. `gate.mjs` takes its own slot. Wait on lock files, never on a process-name search.
- title: Queue heavy test runs
- why: Many parallel sessions running full suites pushed load past 400 and twice crashed the database on its external drive.
- check: gate.mjs and slot.mjs (heavySlots in the local config, default 2)

## P02
Delete a unit's build output when it merges: `node <kit>/scripts/worker.mjs <slug> <unit> --merged`. Do this before the close gate.
- title: Delete build output after a merge
- why: Shared build folders made builds link another branch's crate; separate 16 GB build folders filled the disk and killed every gate.
- check: worker.mjs sets CARGO_TARGET_DIR and CARGO_BUILD_JOBS
- ref: true

## P04
Use a pool test site for a quick run; `test-changed.mjs` locks it. Use your scratch site (`--site`) to migrate or to run beside other tasks. Count only the rows your tests create. Run release gates on a scratch copy named in the approved plan; that approval is the E28 yes.
- title: Give each program its own test site
- why: Sessions sharing one site undid each other's rows and failed each other's gates.
- check: test-changed.mjs locks a free pool site for each run
- ref: true

## P05
Count deleted files before every merge. After a failed start, fix the cause and wait.
- title: Count deleted files before a merge
- why: A duplicate worker deleted 182 tracked files on the work branch.
- check: worker.mjs refuses a unit that is already running
- ref: true

## P06
Stop only processes you started, by process id or your own port. Never kill by name pattern. Keep scripts and temp files in your own worktree.
- title: Stop only what you started
- why: Kill patterns stopped sibling sessions' browsers and jobs, and a worker overwrote the coordinator's gate script.
- ref: true

## P07
Run one program per session. With three or more programs, one director session starts one coordinator per program and registers it: `node <kit>/scripts/programs.mjs register`. Only the user or the director briefs a coordinator. A coordinator briefs only its own workers.
- title: Run one program per session
- why: A side chat re-tasked a session the coordinator also briefed, and two sessions set up the same production site.
- ref: true

## P08
Give every shared resource (shared site or stack, design system, production site, shared contract) one owning program: `node <kit>/scripts/programs.mjs claim <resource> --program <slug>`. Only the owner's coordinator writes to it or briefs a production writer.
- title: Give each shared thing one owner
- why: Parallel programs shipping layers on one shared stack reverted each other.
- check: programs.mjs claim refuses a resource another live program owns
- ref: true

## P09
Merge one unit at a time into the program branch. The program approval covers these merges, and merges of the program branch into a unit branch. Test in three steps. The worker tests at the brief's test level (E06). A merge gets the affected tests. The batch gets one full gate. A unit with a money or permissions floor also gets its own full run, by the checker. A checker reviews only units with a floor (money, permissions, production, contracts) or 250k tokens or more.
- title: Merge and test one unit at a time
- why: Owner, 2026-12-15: a full run and a checker per unit were the longest waits. The batch gate still runs before any push.
- check: test-changed.mjs; gate.mjs (reuses a fresh pass on the same commit)

## P11
Estimate a cross-cutting rebuild at three times a feature unit and split it in two. Before reviewing a resumed unit, check each brief item against the diff.
- title: Plan more time for wide changes
- why: A cross-cutting unit estimated at 110k tokens took 350k, and a paused unit looked finished from its history.
- ref: true

## P12
Run `node <kit>/scripts/health.mjs` before you start a session and after each unit ends. At hold (exit 1), start no session and queue the units. At pause (exit 2), follow the order it prints. Never stop a session during a merge, migrate or commit. A coordinator pauses only its own sessions; the director pauses across coordinators. Write each paused unit and its last commit in `status.md`. Resume one unit at a time, oldest first, when the check is ok.
- title: Check the computer's health first
- why: Seventeen sessions ran at once on one Mac and nothing watched memory. Heavy slots and the disk floor do not stop swap.
- check: health.mjs; worker.mjs refuses a start at hold or pause
- ref: true

## P13
Allow at most two fix rounds for each unit. Then the coordinator gives the director or the user two choices: accept a documented residual, or redesign.
- title: Stop after two fix rounds
- why: Security units looped through many rounds with no stop point.
- ref: true

## P15
A coordinator messages the director only for merges, rulings and user questions. The director sends the user one summary per hour or milestone. It may batch up to 4 program questions, recommended answer first.
- title: Keep messages to the owner few
- why: Three layers copied each report, and single questions waited for hours.
- ref: true

## P16
Use one session for most work. Start parallel sessions only for large parts that share no files. Run at most 3 at once, each in its own worktree, within P01, P08 and P12. Plan at most 2 waves: the shared base first, then everything else.
- title: Prefer one session; run three at most
- why: Owner, 2026-12-15: each session reads the rules and the plan again, and each wave ends with merges and waiting.
- check: worker.mjs (maxParallel, default 3)

## P17
Finish a rename before feature work starts. One lead runs it; each other app makes its own change. Merge or park every unit that overlaps the renamed files first. Steps: `<kit>/patterns/rename-across-apps.md`.
- title: Finish a rename before new features
- why: Owner rule from an earlier rename program: a half-done rename breaks every app that still uses the old name.
- ref: true

## P18
Finish the apps a target app depends on first, only as far as it needs, and pause everything else.
- title: Finish the base apps first
- why: Owner rule from an earlier rename program: work on an app stalls when the apps under it are not ready.
- ref: true
