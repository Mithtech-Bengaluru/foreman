# Tracker: rules-audit
| Req | Brief | Owner | Test | Status |
|---|---|---|---|---|
| RA-01 | U1 | session | `rules.mjs --check --strict`, ste.mjs | merged |
| RA-02 | U2 | session | guard-audit.mjs | merged |
| RA-03 | U2 | session | guard-audit.mjs (3 cases) | merged |
| RA-04 | coordinator | coordinator | doctor | merged |
| RA-05 | U2 | session | guard-audit.mjs | merged |
| RA-06 | U1 + coordinator | session | stale-name grep is empty | merged |
| RA-07, RA-08, RA-09 | U1 | session | `rules.mjs --check --strict`, `skills.mjs docs --check` | merged |
| RA-10 | U3 | session | checks-audit.mjs | merged (E26 hint: hooks/ui-hint.mjs, 3.0.9) |
| RA-11, RA-12, RA-13 | U1 | session | `rules.mjs --check --strict`, word count | merged |
| RA-14, RA-15 | U3 | session | consolidate-audit.mjs | merged |
| RA-16 | coordinator | coordinator | word counts against baseline | merged |

## Pass 2 (2026-12-20, one session per type of instruction)
| Type | Note | Status |
|---|---|---|
| Rules | `pass2/rules.md` | merged |
| Lessons | `pass2/lessons.md` | merged |
| Skills | `pass2/skills.md` | merged |
| Hooks and guard | `pass2/hooks.md` | merged |
| Agents, patterns, templates, docs | `pass2/docs.md` | merged |

Owner decisions: `STATUS.md`, Next.
