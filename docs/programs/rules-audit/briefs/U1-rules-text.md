# Brief: U1-rules-text
- Program: rules-audit | Wave: 1 | Owner: session
- Route: feature | Reason: rule, skill, lesson and pattern text from exact findings
- Floor: none
- Token estimate: 200k

## Goal
Apply every text verdict in `findings/A.md`, `B.md` and `C.md`, with the owner decisions as approved in `approvals.md`.

## Requirement IDs
- RA-01, RA-06 (docs and README part), RA-07, RA-08, RA-09, RA-11, RA-12, RA-13

## Owned files
```owns
kit/rules/[0-9]*.md
kit/rules/RETIRED.md
RULES.md
kit/templates/**
kit/lessons/**
kit/patterns/**
kit/skills/creative/**
kit/skills/enterprise-core/**
kit/skills/frappe-dev/**
kit/skills/medusa-dev/**
kit/skills/nextjs-js/**
kit/skills/orchestrate/**
kit/skills/other-stack/**
kit/skills/rust-dev/**
kit/skills/suggest/**
kit/skills/tidy/**
kit/skills/ui/**
kit/agents/**
docs/using-the-kit.md
README.md
```

## Contracts to read (read-only)
```contracts
docs/programs/rules-audit/findings/*.md
docs/programs/rules-audit/modules/*/G1.md
docs/programs/rules-audit/approvals.md
kit/rules/README.md
```

## Constraints
- Change rules only with `node kit/scripts/rules.mjs add|move|retire|edit|rename`. Never edit generated blocks by hand.
- Before a retire, grep `kit/` for the id; stop and write a question if code cites it.
- Every new rule text passes `node kit/scripts/ste.mjs`.
- Replace project names in lesson `source:` fields with stack labels.
- Stale names: remove `mithtech:`, `mithtech-kit`, `mithtech-claude-kit`, `~/foreman` from your owned files. CHANGELOG stays.
- Record words before and after for `global-CLAUDE.md` and each SKILL.md in your last commit message.

## Hard rules
- Never bypass a hook or the guard. Commit early. Run `node kit/scripts/rules.mjs --check --strict` and `node kit/scripts/skills.mjs docs --check` before you end.
