# Brief: u2-ste
- Program: kit-rules-v2.2 | Wave: 0 | Owner: session
- Route: feature | Reason: one node script with tests
- Floor: none
- Token estimate: 80000

## Goal
Add kit/scripts/ste.mjs. It scores markdown and JSON rule text for ASD-STE100 style compliance.

## Requirement IDs
- R-15: Add kit/scripts/ste.mjs. It scores a file for STE compliance.

## Owned files
```owns
kit/scripts/ste.mjs
kit/ste/**
kit/tests/ste.test.mjs
```

## Contracts to read (read-only)
```contracts
docs/programs/kit-rules-v2.2/requirements.md
kit/scripts/rules.mjs
kit/tests/run.mjs
```

## Constraints
- Use Node built-ins only. Add no dependency.
- Do not copy the ASD-STE100 dictionary. Write our own lists in kit/ste/words.json: unapproved words with approved replacements, and banned vague words.
- Score each checked unit (bullet, sentence, rule text). Pass a unit when it meets every check:
  - an instruction has 20 words or fewer; a description has 25 words or fewer
  - no passive voice (a form of "be" + past participle)
  - an instruction bullet starts with a verb
  - no unapproved word
- Skip code blocks, inline code, tables, front matter, URLs and file paths.
- For rules.json, check each rule's `text`, `why` and `check`.
- CLI: `node kit/scripts/ste.mjs <file|glob...> [--min 80] [--json] [--explain]`. Print the score per file and the failed units with the reason. Exit 1 when a file is under `--min`.
- Allow a per-file opt-out line `<!-- ste: off -->` for quoted or third-party text.
- Do not edit kit/tests/run.mjs or .claude/gate. w2-integrate wires them.

## Done criteria
- R-15 has code and tests in kit/tests/ste.test.mjs (pass, fail and skip cases for each check).
- `node kit/tests/ste.test.mjs` passes.
- Print the current scores of kit/rules.json, kit/skills/orchestrate/SKILL.md and kit/templates/*.md in your final line.

## Gate command
`node kit/tests/ste.test.mjs`
