# Brief: U3-first-features
- Program: feature-map | Wave: 2 | Owner: session
- Route: feature | Reason: write cards, proofs, examples and join tests for six ready packages
- Floor: none
- Session: headless
- Token estimate: 150k

## Goal
Write cards, proofs, examples and join tests for six ready packages.

## Requirement IDs
- FM-20, FM-21: see requirements.md

## Owned files
```owns
# in each of the six feature repos, new files only
feature.json
feature.proof.json
docs/feature-example.*
**/test_feature_joins.py
**/feature-joins.test.*
tests/feature_joins.rs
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
- Repos and limits: G1 of the first-features module.
- Change no feature code. Report a bug as an open item.
- Ask the TonalDepth session before you add files to its two repos.
- Use a free development site only. Never use a protected site.
- Start from the pilot's draft cards and the third trial's texts. Check every line against the code.
- A card names a source label, never an address. A card holds no command.
- The feature exports its join tests. An app calls them; it does not copy them.
- `feature.proof.json` is the release proof: write it with `prove --release` only.

## Hard rules
- Never bypass a hook or the guard.
- Never delete data, rows or folders. Report what should be deleted.
- Work only in your own worktree. Use a temp folder named after the unit.
- Write no customer name, machine name, address or secret in any file.
- Add no package dependency.

## Done criteria
- Every requirement ID above has code and a test.
- `features.mjs prove` ran in each repo whose tests can run. A card without a run stays draft, with the reason.
- Depot join tests cover refused access and wrong input.
- Each example runs.

## Worker tests
Test level (`<kit>/templates/test-levels.md`): connection, plus each package's own full tests once for the proof

## Gate command
`each repo's own test command, run by `features.mjs prove``
