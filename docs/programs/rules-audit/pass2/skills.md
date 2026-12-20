# Pass 2: skills (hand-written text)

Checked every SKILL.md, gates.md, director.md, togaf.md, voices.md. Every cited script, flag and path exists (route, worker, gate, tidy, consolidate, programs, health, minimax, dev-sync, test-changed, frappe-docs, driftcheck, dupcheck, review, foreman.mjs). `skills.mjs docs --check` stays in sync.

## Changes
- orchestrate: removed the Cleanup bullet (it offered `tidy --merged` on its own; Decided 2026-12-15 allows that only at the end of consolidate). End bullet now says consolidate ends with tidy. Ship bullet no longer repeats the E07 `/ship` detail. 1,125 -> 1,104 words.
- frappe-dev: G0 says F27 applies to M and L only (F27 skips S). Full migrate line: dev and test sites only (F22), dropped the E28 repeat and the unclear "gate, production only". dev-sync runs in the bench checkout.
- tidy: added the `kit` area (script has it); lists it as a finding area.
- creative: description cut to one sentence plus trigger.
- orchestrate/togaf.md: table had no header row (did not render). Added one.
- No change: consolidate, suggest, ui, enterprise-core, medusa-dev, nextjs-js, rust-dev, other-stack, gates.md, director.md (cites were true, order right, no repeated rule text).

## Open owner items
1. Word targets (orchestrate 1,050, frappe-dev 710): orchestrate 1,104 (54 over target), frappe-dev 733 (23 over); not reached without losing a step. The rest is rule and lesson blocks, which belong to the other sessions.
2. `worker.mjs <slug> <unit> --merged` (deletes a unit's build folders) is in no skill. Add it to orchestrate section 5, or leave it unused?
3. orchestrate and consolidate both end in a push. The orchestrate ship step asks for the E07 yes, then consolidate asks again via its own request. Decide whether orchestrate should stop at the PR and leave pushing to consolidate.
4. suggest and tidy are `disable-model-invocation`; their descriptions say who starts them, fine. tidy `--apply` is not in the skill by design (user approves per area in chat).
