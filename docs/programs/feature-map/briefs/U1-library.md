# Brief: U1-library
- Program: feature-map | Wave: 1 | Owner: session
- Route: feature | Reason: build the card format, the stack table, the list, the proof, verify and the core features.mjs commands
- Floor: contracts
- Session: headless
- Token estimate: 200k

## Goal
Build the card format, the stack table, the list, the proof, verify and the core features.mjs commands.

## Requirement IDs
- FM-01 to FM-06 (core commands), FM-09, FM-23, FM-24, FM-27, FM-29: see requirements.md

## Owned files
```owns
kit/lib/features.mjs
kit/lib/stacks.mjs
kit/lib/proof.mjs
kit/scripts/features.mjs
kit/tests/features.mjs
kit/tests/features-sample/**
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
- Commands and texts follow the G2 page of the library module. Core commands: find, show, list, match, add, prove, verify, check.
- First read the pilot result in G3 of the library module. Build no command that it removed.
- Reuse the text checks of `kit/lib/inbox.mjs` for all card text: plain text, fixed lengths, no links, no commands. Do not change that file.
- A card holds no command and no address. No script runs a command that comes from the list.
- The stack table is data. A new stack needs one row and no code change. Cover Frappe, Medusa, Rust, web, Node, Flutter, React Native, Go, plain Python and one invented stack.
- For the stack of a file, use the nearest manifests. Cover the cases in plan.md section 6. Add a test that compares the result with session start on the same sample folders.
- "Code changed" is a git diff from the proven commit, without the card and the proof. Add no hash code.
- `prove` runs only inside the feature's own repo. `prove --release` writes the release proof; plain `prove` writes a local proof.
- `verify` checks the four conditions of plan.md section 5 and names the one that fails.
- `add` changes only the dependency file, the lock file and the join test file. On a wrong stack, version, registry, bench conflict or missing access it changes nothing.
- `add` reads the registry for a scope from the package tool's own settings command. It reads no credential file and writes none.
- In a folder with `factory.yaml`, `add` changes nothing and prints the factory step.
- The list is read from a folder. Unit U4 fills that folder; here the tests use invented cards.

## Hard rules
- Never bypass a hook or the guard.
- Never delete data, rows or folders. Report what should be deleted.
- Work only in your own worktree. Use a temp folder named after the unit.
- Write no customer name, machine name, address or secret in any file.
- Add no package dependency.

## Done criteria
- Every requirement ID above has code and a test.
- A changed file, a changed framework version and a changed dependency each make `verify` fail with its reason.
- An override in Frappe hooks, an npm override or patch folder, and a Cargo patch each make `verify` fail.
- Two apps on one bench with two versions, another registry, a broken card, and switched off: each has a test.
- `find` answers in under 200 ms with 60 cards.

## Worker tests
Test level (`<kit>/templates/test-levels.md`): new; contracts floor: also the full kit tests, once

## Gate command
`node kit/tests/run.mjs --quiet && node kit/scripts/rules.mjs --check --strict && node kit/scripts/skills.mjs docs --check`
