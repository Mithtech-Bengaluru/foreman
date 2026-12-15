# Brief: {{unit}}
- Program: {{slug}} | Wave: {{wave}} | Owner: session (or `person:<name>`)
- Route: {{route-id}} | Reason: {{one line}}
- Floor: {{money, permissions, production, contracts, or none}}
- Token estimate: {{tokens}}

<!-- Write in ASD-STE100 style (rule C02): bullets, active voice, one instruction per sentence, at most 20 words. Never paste code. -->

## Goal
{{one or two sentences}}

## Requirement IDs
- {{R-001}}: {{one line}}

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
- {{placement, reuse decisions from G0, data owner}}

## Hard rules
- Never bypass a hook or the guard.
- Never delete data, rows or folders. Report what should be deleted.
- Do not revert files or remove worktrees in probes. Use a fresh scratch folder and list leftovers.
- Follow the stack rules for probes (Frappe: rule F28).
- Work only in your own worktree (first on the Python path for its tests). Use a temp folder named after the unit and free ports per run. Timing tests wait for a calm machine.

## Done criteria
- Every requirement ID above has code and a test.
- {{criteria}}

## Worker tests
<!-- test-changed.mjs picks the tests. Name here what it cannot find, plus lint and types. -->
`{{lint, types, extra tests}}`

## Gate command
<!-- The app's full suite. The checker runs it once; the worker does not. -->
`{{command}}`

## Dupcheck intended (optional)
<!-- dupcheck-intended: <DocType>.<field> - <reason> -->
