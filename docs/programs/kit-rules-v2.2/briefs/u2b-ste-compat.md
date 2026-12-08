# Brief: u2b-ste-compat
- Program: kit-rules-v2.2 | Wave: 0 | Owner: session
- Route: feature | Reason: keep one ste.mjs with the 2.2.0 interface
- Floor: none
- Token estimate: 40000

## Goal
Make our kit/scripts/ste.mjs replace the kit 2.2.0 version without breaking its callers.

## Requirement IDs
- R-15: Add kit/scripts/ste.mjs. It scores a file for STE compliance.
- R-16: Make the gate fail below 80% STE on kit docs and generated briefs.

## Owned files
```owns
kit/scripts/ste.mjs
kit/ste/**
kit/tests/ste.test.mjs
```

## Contracts to read (read-only)
```contracts
kit/tests/run.mjs
.claude/gate
kit/rules.json
```

## Constraints
- Read the 2.2.0 version: `git show 522ae39:kit/scripts/ste.mjs`. Read its tests in kit/tests/run.mjs (section "ASD-STE100 check").
- Keep every 2.2.0 caller working: `--check`, `--verbose`, `--min`, no-file default set, and the exports `MAX_WORDS`, `sentences`, `problems`, `proseOf`, `score`.
- Default set with no files: rule text in rules.json, lessons as info only, every kit/skills/*/SKILL.md. Skip generated `kit-rules` and `kit-lessons` blocks.
- Add "utilized", "utilizes" and the other forms of the unapproved words to kit/ste/words.json.
- Do not edit kit/tests/run.mjs or .claude/gate.

## Done criteria
- `node kit/tests/run.mjs --quiet` passes, including the 2.2.0 STE tests.
- `node kit/tests/ste.test.mjs` passes.
- `node kit/scripts/ste.mjs --check` exits 0 on the current kit.

## Gate command
`node kit/tests/run.mjs --quiet && node kit/tests/ste.test.mjs && node kit/scripts/ste.mjs --check`
