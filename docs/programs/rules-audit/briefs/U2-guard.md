# Brief: U2-guard
- Program: rules-audit | Wave: 1 | Owner: session
- Route: feature | Reason: guard and route-guard fixes with tests
- Floor: none
- Token estimate: 100k

## Goal
Narrow three guard over-blocks, add the E20 line to every ask, and fix the route guard after an effort change. Add no block or ask.

## Requirement IDs
- RA-02, RA-03, RA-05

## Owned files
```owns
kit/lib/guard.mjs
kit/hooks/**
kit/tests/guard-audit.mjs
```

## Contracts to read (read-only)
```contracts
docs/programs/rules-audit/findings/A.md
docs/programs/rules-audit/findings/baseline.md
kit/tests/run.mjs
```

## Constraints
- `git checkout -- <paths>` and `git checkout <ref> -- <paths>`: ask only when a named path has uncommitted changes.
- `git worktree remove --force`: ask only when that worktree is dirty or its branch has unpushed commits.
- `rm -r $VAR/...`: expand the variable from the same command line when it can; then apply the safe-target test.
- `callerOf()`: after the last assistant record, apply a later `set_session_effort` or `set_session_model` call on "self".
- Every `ask` message ends with the E20 text that `deny` already has.
- Export your tests as a function like `kit/tests/git.mjs`; the coordinator wires it into `run.mjs`. Run it from a small runner in your worktree.
- `protectedSites`: leave the entry; the coordinator moves it.

## Hard rules
- Never bypass a hook or the guard. Commit early. Run `node kit/tests/run.mjs --quiet` before you end.
