# Brief: U2-sessions
- Program: feature-map | Wave: 2 | Owner: session
- Route: feature | Reason: bring the list to sessions, plans, briefs and the final check
- Floor: contracts
- Session: headless
- Token estimate: 140k

## Goal
Bring the list to sessions, plans, briefs and the final check.

## Requirement IDs
- FM-11 to FM-13, FM-15 to FM-19: see requirements.md. FM-14 is deferred: build no write hook.

## Owned files
```owns
kit/hooks/session-start.mjs
app/crates/hook/**
app/crates/kit-core/src/session.rs
kit/scripts/check-changed.mjs
kit/skills/orchestrate/**
kit/skills/ui/**
kit/skills/*/SKILL.md
kit/agents/**
kit/rules/**
kit/templates/**
RULES.md
docs/using-the-kit.md
README.md
kit/tests/features-hooks.mjs
```

## Contracts to read (read-only)
```contracts
docs/programs/feature-map/requirements.md
docs/programs/feature-map/plan.md
docs/programs/feature-map/adr/*.md
docs/programs/feature-map/modules/*/G1.md
docs/programs/feature-map/modules/*/G2.html
```

## Constraints
- Session start only prints the ready-made file. The Node hook and foreman-hook give the same output.
- Session start shows tested and approved features only, and one safety line for a withdrawn version. A stack with no such feature prints nothing.
- The list text comes from the ready-made file per stack. Name no stack in the hook code.
- `check-changed.mjs` gets one report-only check that calls `features.mjs check`.
- `test-levels.md`: a library feature is proven only when `verify` passes. Keep the "critical" row.
- Start from `main`. If `main` has the one-plan format (kit 3.3.0: a Features column in `kit/templates/plan.md`, a features block in `kit/templates/brief.md`), fill and check those. Add no second table, block or hook.
- Use the text of the third trial as the start for the planning step: once by requirement, once by feature.
- Put each instruction in one place. Keep the skills within their word targets. Remove the catalogue steps that the list replaces.
- Change rule text in `kit/rules/` and regenerate. Never edit generated blocks by hand.
- The saved trial set stays outside the repo, in the folder the local config names. The repo gets a small invented sample.

## Hard rules
- Never bypass a hook or the guard.
- Never delete data, rows or folders. Report what should be deleted.
- Work only in your own worktree. Use a temp folder named after the unit.
- Write no customer name, machine name, address or secret in any file.
- Add no package dependency.

## Done criteria
- Every requirement ID above has code and a test.
- The parity test passes for the new output.
- On 1,000 real files `check` stays silent on at least 95%.
- With `features: false` nothing new appears.

## Worker tests
Test level (`<kit>/templates/test-levels.md`): new; contracts floor: also the full kit tests, once

## Gate command
`node kit/tests/run.mjs --quiet && node kit/scripts/rules.mjs --check --strict && node kit/scripts/skills.mjs docs --check`
