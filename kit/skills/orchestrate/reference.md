# orchestrate: reference

Rare rules and lessons. Generated from `kit/rules/` and `kit/lessons/`; edit those files, not this one.

## Rules
- P02: Delete a unit's build output when it merges: `node <kit>/scripts/worker.mjs <slug> <unit> --merged`. Do this before the close gate.
- P03: Start no unit when the drive has less than `minFreeGB` free (default 30); free merged units' build output first.
- P04: Give each program its own test site. Run release gates on a fresh private copy; the approved plan names it, and that approval is the E28 yes. Tests count only the rows they create. Migrate a shared dev site only from the bench checkout.
- P05: Count deleted files before every merge. After a failed start, fix the cause and wait.
- P07: Run one program per session. With three or more programs, one director session starts one coordinator per program and registers it: `node <kit>/scripts/programs.mjs register`. Only the user or the director briefs a coordinator. A coordinator briefs only its own workers.
- P08: Give every shared resource (shared site or stack, design system, production site, shared contract) one owning program: `node <kit>/scripts/programs.mjs claim <resource> --program <slug>`. Only the owner's coordinator writes to it or briefs a production writer.
- P10: Workers commit early, run their tests in the foreground before ending a turn, and resume their own session after a token cap. Headless workers start lean, without MCP servers.
- P11: Estimate a cross-cutting rebuild at three times a feature unit and split it in two. Before reviewing a resumed unit, check each brief item against the diff.
- P13: Allow at most two fix rounds for each unit. Then the coordinator gives the director or the user two choices: accept a documented residual, or redesign.
- P15: A coordinator messages the director only for merges, rulings and user questions. The director sends the user one summary per hour or milestone. It may batch up to 4 program questions, recommended answer first.
- P17: Finish a rename before feature work starts. One lead runs it; each other app makes its own change. Merge or park every unit that overlaps the renamed files first. Steps: `<kit>/patterns/rename-across-apps.md`.
- P18: Finish the apps a target app depends on first, only as far as it needs, and pause everything else.
