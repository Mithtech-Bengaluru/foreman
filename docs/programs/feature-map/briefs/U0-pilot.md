# Brief: U0-pilot
- Program: feature-map | Wave: 0 | Owner: session
- Route: feature | Reason: build one small Frappe app from a brief that holds hand-written feature cards, and measure it
- Floor: permissions
- Session: visible
- Token estimate: 240k

## Goal
Learn if a session that gets the cards uses the features well and saves time. Change no kit file and no feature repo.

## Requirement IDs
- FM-22: see requirements.md

## Owned files
```owns
# a scratch folder outside every product repo; the coordinator names it at the start
cards/**
request_desk/**
docs/programs/feature-map/pilot-report.md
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
- Requirements P-1 to P-8 and the four features: G1 of the pilot module. Decision D7 may replace the sample app.
- Write the five cards by hand from the third trial's texts. Check every line against the feature's code.
- Install each feature at one fixed commit or tag. Call only what its card lists under offers. Copy no feature code.
- The features are drafts. The coordinator runs each feature's own tests once on the site, before the build.
- Use the framework's own form and list. Draw no custom screen.
- If a feature's limit is not met on the site, name the limit and build no copy.
- Mark each requirement: use, extend, or new with a reason.
- List every step you did by hand that a script could do.
- Use one free development site from the pool. Never use a protected site. Install the app on no other site.
- The control plan and the review run in separate fresh sessions that do not see this build.

## Hard rules
- Never bypass a hook or the guard.
- Never delete data, rows or folders. Report what should be deleted.
- Work only in your own worktree. Use a temp folder named after the unit.
- Write no customer name, machine name, address or secret in any file.
- Add no package dependency.

## Done criteria
- Every requirement ID above has code and a test.
- P-1 to P-8 work, with tests as a second user without access.
- The report holds every measure of plan.md section 10, the baseline, the control plan's count and the list of manual steps.
- The report says pass or stop by the lines in plan.md section 10. It starts nothing.

## Worker tests
Test level (`<kit>/templates/test-levels.md`): new; permissions floor: also the app's full tests, once

## Gate command
`the pilot app's own tests on the free site, run by the coordinator`
