# orchestrate: reference

Rare rules and lessons. Generated from `kit/rules/` and `kit/lessons/`; edit those files, not this one.

## Rules
- P02: Delete a unit's build output when it merges: `node <kit>/scripts/worker.mjs <slug> <unit> --merged`. Do this before the close gate.
- P04: Use a pool test site for a quick run; `test-changed.mjs` locks it. Use your scratch site (`--site`) to migrate or to run beside other tasks. Count only the rows your tests create. Run release gates on a scratch copy named in the approved plan; that approval is the E28 yes.
- P05: Count deleted files before every merge. After a failed start, fix the cause and wait.
- P06: Stop only processes you started, by process id or your own port. Never kill by name pattern. Keep scripts and temp files in your own worktree.
- P07: Run one program per session. With three or more programs, one director session starts one coordinator per program and registers it: `node <kit>/scripts/programs.mjs register`. Only the user or the director briefs a coordinator. A coordinator briefs only its own workers.
- P08: Give every shared resource (shared site or stack, design system, production site, shared contract) one owning program: `node <kit>/scripts/programs.mjs claim <resource> --program <slug>`. Only the owner's coordinator writes to it or briefs a production writer.
- P11: Estimate a cross-cutting rebuild at three times a feature unit and split it in two. Before reviewing a resumed unit, check each brief item against the diff.
- P12: Run `node <kit>/scripts/health.mjs` before you start a session and after each unit ends. At hold (exit 1), start no session and queue the units. At pause (exit 2), follow the order it prints. Never stop a session during a merge, migrate or commit. A coordinator pauses only its own sessions; the director pauses across coordinators. Write each paused unit and its last commit in `status.md`. Resume one unit at a time, oldest first, when the check is ok.
- P13: Allow at most two fix rounds for each unit. Then the coordinator gives the director or the user two choices: accept a documented residual, or redesign.
- P15: A coordinator messages the director only for merges, rulings and user questions. The director sends the user one summary per hour or milestone. It may batch up to 4 program questions, recommended answer first.
- P17: Finish a rename before feature work starts. One lead runs it; each other app makes its own change. Merge or park every unit that overlaps the renamed files first. Steps: `<kit>/patterns/rename-across-apps.md`.
- P18: Finish the apps a target app depends on first, only as far as it needs, and pause everything else.

## Lessons
- RG09: Write every grant in both the brief owns block and the units table. Make coordinator brief edits on the work branch before merging it into the unit branch. A worker's owned-file list comes from the brief's owns block. A grant written only in the units table never reaches the guard hook, so the guard blocks the worker.
- OG26: In Node, write a large answer to a pipe with process.stdout.write(text, () => process.exit(0)), never console.log then process.exit. The parent read only the first 64 KB and failed to parse the JSON.
