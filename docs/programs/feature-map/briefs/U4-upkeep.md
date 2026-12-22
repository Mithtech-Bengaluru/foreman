# Brief: U4-upkeep
- Program: feature-map | Wave: 2 | Owner: session
- Route: feature | Reason: build sharing through the data branch, the daily fetch, withdrawn versions, audit, upgrade, problem reports and the use figures
- Floor: contracts
- Session: headless
- Token estimate: 130k

## Goal
Build sharing through the data branch, the daily fetch, withdrawn versions, audit, upgrade, problem reports and the use figures.

## Requirement IDs
- FM-06 (sharing and upkeep commands), FM-07, FM-08, FM-10, FM-25, FM-26, FM-28: see requirements.md

## Owned files
```owns
kit/lib/features-share.mjs
kit/lib/features-upkeep.mjs
kit/scripts/features-share.mjs
kit/tests/features-share.mjs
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
- Commands and texts follow the G2 page of the upkeep module: publish, send, accept, sync, upgrade, audit, problem, stats.
- The coordinator wires these commands into `kit/scripts/features.mjs` and the daily job at merge time. Do not edit those files.
- An offer is a pointer: feature, stack, repo, commit and the list entry it started from. `accept` reads the card from the named commit when that repo is on this computer.
- `accept` reads single files from `features-inbox`. It never merges a branch. It writes to `features` from its own temp worktree and never changes the kit checkout.
- `accept` makes no kit release, no tag and no change to `main`. It asks before the push.
- An offer that started from an older entry is refused, with both versions shown.
- Do not change `contribute.mjs`, `maintain.mjs` or `kit/lib/inbox.mjs`.
- The fetch reads data only, cannot stop to ask for a password, has a time limit and never changes a checkout.
- Check every card again when the list is read. Leave out a card that fails and name it.
- A computer that is ahead of the remote reads its own copy.
- `audit` reads the lock files of the projects that `projectDirs` in `kit/lib/folders.mjs` gives. It reads no site config and no credential file.
- `upgrade` on Frappe names every app on the bench that uses the feature.
- `problem` and `stats` write and read a local log only. An escaped bug uses `gate.mjs --escaped`.
- Test with local bare repos in a temp folder. Push to no real remote.

## Hard rules
- Never bypass a hook or the guard.
- Never delete data, rows or folders. Report what should be deleted.
- Work only in your own worktree. Use a temp folder named after the unit.
- Write no customer name, machine name, address or secret in any file.
- Add no package dependency.

## Done criteria
- Every requirement ID above has code and a test.
- Offline, old list, broken list, private name, two offers of one card, a forged proof, a withdrawn version and switched off: each has a test.
- A file on `features-inbox` that is not an offer changes nothing.
- After `accept`, the kit checkout, `main` and the kit version are unchanged.

## Worker tests
Test level (`<kit>/templates/test-levels.md`): new; contracts floor: also the full kit tests, once

## Gate command
`node kit/tests/run.mjs --quiet && node kit/scripts/rules.mjs --check --strict && node kit/scripts/skills.mjs docs --check`
