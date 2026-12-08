# Plan: kit-rules-v2.2
Approved by the owner in chat on 2026-12-08. Ships as 2.3.0 on top of kit 2.2.0 (owner decision 2026-12-08). The owner's process replaces review.mjs gates for this program.

| Unit | Wave | Owned files | Route | Tokens |
|---|---|---|---|---|
| u1-audit | W0 | docs/programs/kit-rules-v2.2/audit.md | architecture, floor contracts | 120k |
| u2-ste | W0 | kit/scripts/ste.mjs, kit/ste/**, kit/tests/ste.test.mjs | feature | 80k |
| u3-rules | W1 | kit/rules.json and generated files | architecture, floor contracts | 200k |
| u4-approvals | W1 | kit/review.mjs, uiApproval setting | feature | 120k |
| u5-process | W1 | orchestrate gates.md and SKILL.md, templates | feature | 120k |
| u6-ste-docs | W2 | other skills, agents, README.md | feature | 150k |
| w2-integrate | W2 | .claude/gate, tests wiring, VERSION, plugin.json, CHANGELOG, HANDOFF | light | 40k |
| ship | W3 | none | orchestrator | 30k |

- Branch: `feat/kit-rules-v2.2` from main. Units: `unit/kit-rules-v2.2/<unit>`.
- Wave 1 briefs come after the owner approves the audit.
