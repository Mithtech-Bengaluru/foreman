# Plan: rules-audit

## Units (one wave; disjoint owned files)
| Unit | Wave | Owned files | Model/effort | Reason | Tokens | Owner |
|---|---|---|---|---|---|---|
| U1-rules-text | 1 | `kit/rules/[0-9]*.md`, `kit/rules/RETIRED.md`, `RULES.md`, `kit/templates/**`, `kit/lessons/**`, `kit/patterns/**`, `kit/skills/**` except `consolidate/`, `kit/agents/**`, `docs/using-the-kit.md`, `README.md` | sonnet/medium (route feature) | text from exact findings; owns every generated file, so it alone runs `rules.mjs` | 200k | session |
| U2-guard | 1 | `kit/lib/guard.mjs`, `kit/hooks/**`, `kit/tests/guard-audit.mjs` | sonnet/medium (route feature) | guard changes need tests; relaxes asks only | 100k | session |
| U3-checks | 1 | `kit/scripts/check-changed.mjs`, `kit/scripts/ste.mjs`, `kit/scripts/rules.mjs`, `kit/lib/rulesrc.mjs`, `kit/scripts/consolidate.mjs`, `kit/skills/consolidate/**`, `kit/tests/checks-audit.mjs`, `kit/tests/consolidate-audit.mjs` | sonnet/medium (route feature) | report-only checks and consolidate tests | 130k | session |

Seams (coordinator): `kit/rules/README.md` enforcer list (before the units start), `kit/tests/run.mjs` import lines, `CHANGELOG.md`, `kit/VERSION` with `kit/.claude-plugin/plugin.json`, `STATUS.md`, local config, `/Volumes/bay/Coding/CLAUDE.md:13`.
Merge order: U3, U2, U1 (U1 last: it regenerates the blocks over everything). Affected tests per merge, then one full gate.
Budget: Phase 1 done; Phase 3 about 430k, coordination about 50k.
