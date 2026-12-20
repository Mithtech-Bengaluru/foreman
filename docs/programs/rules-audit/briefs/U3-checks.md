# Brief: U3-checks
- Program: rules-audit | Wave: 1 | Owner: session
- Route: feature | Reason: report-only checks and consolidate tests
- Floor: none
- Token estimate: 130k

## Goal
Add the report-only checks the audit proposes, and prove `consolidate.mjs` covers clones, symlinks, remotes and version clashes.

## Requirement IDs
- RA-10, RA-14, RA-15

## Owned files
```owns
kit/scripts/check-changed.mjs
kit/scripts/ste.mjs
kit/scripts/rules.mjs
kit/lib/rulesrc.mjs
kit/scripts/consolidate.mjs
kit/skills/consolidate/**
kit/tests/checks-audit.mjs
kit/tests/consolidate-audit.mjs
```

## Contracts to read (read-only)
```contracts
docs/programs/rules-audit/findings/B.md
docs/programs/rules-audit/findings/C.md
docs/programs/rules-audit/findings/A.md
docs/programs/rules-audit/modules/consolidate/G1.md
```

## Constraints
- Checks report only; exit code stays 0 on a finding. List: B.md section 5 (eight), C.md V02, E25, E26.
- `ste.mjs` also reads lesson and pattern lines, but its exit code for them stays report-only.
- `rules.mjs --check` reports a retired id still cited in `kit/`.
- Consolidate tests use temp repos only: two clones of one repo, a symlinked folder, a mirror and a dead remote, two branches setting one version.
- Reword the consolidate skill per A.md; 350 words or less.
- Export tests as functions like `kit/tests/git.mjs`; the coordinator wires them into `run.mjs`.

## Hard rules
- Never bypass a hook or the guard. Push nothing. Commit early. Run `node kit/tests/run.mjs --quiet` before you end.
