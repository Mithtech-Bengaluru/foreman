# Pass 2: core set (session, build, git, data, done, ui, parallel, creative; orchestrate, ui, creative, consolidate, suggest, tidy; agents; lessons)

Checked each rule's `check:` label against the code (guard, ship.mjs, worker.mjs, programs.mjs, health.mjs, slot.mjs, minimax.mjs, check-changed.mjs, ui-hint). All labels match real behaviour. No rule retired.

## Changed
- E08: now says "no uncommitted changes" (the guard deploy gate already requires a clean tree).
- orchestrate SKILL: removed the "Cleanup ... ask once, then tidy --merged" line. It contradicted the 2026-12-15 decision (cleanup is never offered by itself; only consolidate ends with `tidy.mjs --merged`). Cut STE passives and long lines (1,125 to about 1,100 words).
- consolidate step 6, tidy "lessons" area: active voice.
- creative SKILL step 2: dropped the repeat of E36 "review the result yourself"; points to E36.
- agents/worker: removed "Resume your own session after a token cap". worker.mjs kills the unit at 150% and the coordinator resumes it; a worker cannot.
- lessons: sources `two-macs` (OG10) and `foreman` (OG26) renamed to stack names (decision 2026-12-20).

## Checked, left as is
- E04, E14/U01 (E14 is the load trigger, U01 the detail), E33, E35, E37, P06, P13, P15, P17, P18 are judgement rules with no check; fine.
- Agents: checker, architect, indexer, light match the scripts they call (contribute.mjs flags, dev-sync, typecheck, dupcheck).
- Remaining `ste.mjs` hits in my files are false positives ("a X route" placeholder, "STATUS.md:" label, "lists").

## Owner items
1. OG26 (Node stdout/pipe lesson) sits in `lessons/parallel.md` but is not about parallel work; it belongs in `lessons/other.md` (not my file). Its id prefix OG suggests the same.
2. OG10 is an owner rule (save videos in `000.Video`), not a lesson; consider a creative rule (new rule id).
3. Generated text "search the 1 lessons" (rules.mjs / skills generator): plural fix is outside my files.
4. Guard gaps already in STATUS (`pkill`, `gh pr merge`) mean P06 and E07 merge are judgement only; no change proposed.
