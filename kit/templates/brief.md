# Brief: {{unit}}
- Program: {{slug}} | Wave: {{wave}} | Owner: session (or `person:<name>`)
- Route: {{route-id}} | Reason: {{one line}}
- Floor: {{money, permissions, production, contracts, or none}}
- Session: {{headless, or visible when the user wants to watch or decide}}
- Checked: each "not affected" claim against code; each installed-app or site fact against the app list.
- Token estimate: {{tokens}}

<!-- Write in ASD-STE100 style (rule E37): bullets, active voice, one instruction per sentence, at most 20 words. Never paste code. -->

## Goal
{{one or two sentences}}

## Requirement IDs
- {{R-001}}: {{one line}}

## Features to use
<!-- From the Features column of the plan. A script may refill the lines between the markers; write nothing else there. -->
<!-- features:start -->
- none
<!-- features:end -->

## Owned files
<!-- One glob per line. worker.mjs copies these to .claude/owns.txt; the guard blocks edits elsewhere. -->
```owns
{{apps/framith_x/framith_x/doctype/x/**}}
```

## Contracts to read (read-only)
```contracts
{{docs/programs/<slug>/contracts/*.md}}
```

## Constraints
- {{placement, reuse decisions from the plan, data owner}}

## Hard rules
- Never bypass a hook or the guard.
- Never delete data, rows or folders, except the scratch sites and build output you made. Report the rest.
- Do not revert files or remove worktrees in probes. Use a fresh scratch folder and list leftovers.
- Follow the stack rules for probes (Frappe: rule F28).
- Work only in your own worktree (first on the Python path for its tests). Use a temp folder named after the unit and free ports per run. Timing tests wait for a calm machine.

## Done criteria
- Every requirement ID above has code and a test.
- {{criteria}}

## Worker tests
Test level (`<kit>/templates/test-levels.md`): {{style | connection | changed | new | critical}}
`node <kit>/scripts/test-changed.mjs`, then `{{lint, types, tests it cannot find}}`

## Gate command
<!-- The app's full suite, for the one run after all units are merged. -->
`{{command}}`

## Dupcheck intended (optional)
<!-- dupcheck-intended: <DocType>.<field> - <reason> -->
