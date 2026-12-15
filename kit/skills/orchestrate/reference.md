# orchestrate: reference

Rare rules and lessons. Generated from `kit/rules/` and `kit/lessons/`; edit those files, not this one.

## Rules
- P07: Work one program at a time, each in its own session. Only with three or more programs at once, one director session starts one coordinator per program and registers it (`node <kit>/scripts/programs.mjs register`). Only the user or the director briefs a coordinator. A coordinator briefs only its own workers.
- P08: Give every shared resource (shared site or stack, design system, production site, shared contract) one owning program: `node <kit>/scripts/programs.mjs claim <resource> --program <slug>`. Only the owner's coordinator writes to it or briefs a production writer.
- P15: A coordinator messages the director only for merges, rulings and user questions. The director sends the user one summary per hour or milestone. It may batch up to 4 program questions, recommended answer first.
