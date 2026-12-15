---
name: suggest
description: Look at this computer's numbers and add suggestions for faster work to Foreman.
disable-model-invocation: true
---

# suggest

The user starts this with `/mithtech:suggest`. Never start it yourself.

1. Run `node <kit>/foreman.mjs report`. It prints counts: time per kind of run, questions, guard blocks, tokens, problems and the suggestions that exist.
2. Find at most 5 new ideas with evidence in those numbers. Kinds: Tool, Hook, Instruction, Tests, Workflow. Skip what is there already, dismissed ones included.
3. Check each idea against the kit first (E01): name the script, rule or hook it would extend. For a tool, check its licence and that it runs on macOS, Windows and Linux.
4. Add them with `node <kit>/foreman.mjs suggest -` and a JSON list on standard input. Required for each: `kind`, `title`, `change`, `helps`, `slows`, `time`, `tokens`, `mac`, `evidence`, `from`. Optional: `effort`, `risk`, `rule`, `text` (the new rule text).
   - `slows` is never empty: say how the idea could slow work down or go wrong.
   - `time`, `tokens` and `mac` (computer load) use: much better, better, a little better, no change, a little worse, worse.
   - `evidence` quotes the numbers. `from` names this session and project.
5. Tell the user how many you added, and that they accept or dismiss them in Foreman. Change nothing else.
