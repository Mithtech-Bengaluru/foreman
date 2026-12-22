# Kit rules: the single source

Every kit rule lives here, one group per file; file order is group order. Lessons live in `../lessons/<stack>.md`.
`node kit/scripts/rules.mjs` generates RULES.md (with each rule's reason and check), the global CLAUDE.md template,
the rule and lesson blocks in the stack skills and each skill's reference.md. Never edit those by hand.

## Format
```
# <group title>
- group: <id>
- skill: <skill name, or none for rules every session follows>

## <rule id>
<rule text; several lines are joined with one space>
- why: <reason, shown in RULES.md only>
- check: <hook, script or checker that enforces it; leave out for a judgement rule>
- ref: true            (rare stack rule: goes to the skill's reference.md, read on demand)
- was: <old ids>       (ids this rule had before)
```

## Commands
- `rules.mjs add <group> "<text>" [--why ".."] [--check ".."] [--ref]`: adds the rule with the next free id.
- `rules.mjs edit <id> [--text ".."] [--why ".."] [--check ".."]`: changes a rule.
- `rules.mjs rename <group> "<title>"`: gives a category a new title.
- `rules.mjs move <id> <group>`: moves a rule; a new prefix gives a new id, and the old id goes to `was`.
- `rules.mjs retire <id> "<reason>"`: removes a rule; its id stays reserved in `RETIRED.md`.
- `rules.mjs show <id>`: finds a rule by current, old or retired id.
- `rules.mjs --check [--strict]`: fails when generated files are stale; `--strict` also fails on an unknown check label.

Ids never change in place and are never reused. A check label must start with a known enforcer
(guard, route-guard, session-start, settings deny, git ship, consolidate skill, dupcheck, review.mjs, gate.mjs, test-changed.mjs,
slot.mjs, health.mjs, worker.mjs, programs.mjs, ste.mjs, check-changed.mjs, ui-hint, ask-hint, offload hook).
