# Brief: u1-audit
- Program: kit-rules-v2.2 | Wave: 0 | Owner: session
- Route: architecture | Reason: rule contracts for every session; owner decisions
- Floor: contracts
- Token estimate: 120000

## Goal
Audit every rule in kit/rules.json. Write one report. Change no rule.

## Requirement IDs
- R-17: Give each rule an id, text, why and check. Show conflicts and duplicates first.

## Owned files
```owns
docs/programs/kit-rules-v2.2/audit.md
```

## Contracts to read (read-only)
```contracts
kit/rules.json
kit/conflicts.json
kit/templates/global-CLAUDE.md
kit/skills/orchestrate/gates.md
docs/programs/kit-rules-v2.2/requirements.md
```

## Constraints
- Read rules.json. Do not edit it.
- List each conflict: rule ids, the two texts, the effect, a proposed fix.
- List each duplicate: rule ids, the shared instruction, the rule that keeps it.
- List each rule without `why` or `check`. Propose a `why` and a `check` for it.
- List the rules that R-01 to R-16 change, mainly E04 and E14. Propose new text.
- Write all text in ASD-STE100 style: verb first, active voice, 20 words or fewer per bullet.
- Write proposals as before/after pairs, so the owner can approve each one.
- Do not ask the owner questions. Write open points to .claude/tasks/kit-rules-v2.2/questions.md.

## Done criteria
- audit.md covers all 79 rules.
- audit.md has sections: Conflicts, Duplicates, Missing why or check, Changes for R-01 to R-16.
- Commit audit.md on your unit branch.

## Gate command
`node kit/scripts/rules.mjs --check`
