# Rules audit, pass 2: rules (kit/rules/*.md)

Method: every rule read against the code it names (guard, settings.kit.json, worker, programs, health, slot, gate, ship, minimax, check-changed, ui-hint). All named scripts, patterns, templates and files exist; all check labels match real code. Pass-1 verdicts not re-opened.

## Changes (ids stable)
| id | change | why |
|---|---|---|
| E14 | Text cut to "load the ui skill; it holds the approvals (U01)" | The wireframe approval is U01's; one owner. Global template 681 words (was 685+). |
| E01 | Check: "dupcheck (run by hand, no hook runs it)" | Label claimed enforcement; nothing calls dupcheck.mjs. |
| E07 | Check says what is enforced | Guard blocks force, --all, --mirror only; plain push has no check (Decided 2026-11-18); `git ship` never pushes main. |
| P09 | Removed "Never switch branches in a shared checkout" | Repeats E32. |
| P17, P18 | Why no longer names a project | No project names in rules. |
| E20, E07, E08, E10, E37, F27, P12, P15 | Why sentences made active | ste.mjs: 0 sentences left to fix in `kit/rules/`. |

## Verified, no change
E17 (session-start), E20 (guard deny/ask text), E09 (guard + settings deny), E10, E28, E08 (deploy gate in guard-rules.json), E26 (ui-hint once per session), E25, F13, F15, F28, M10, R01, R02, R05, V02 (check-changed report only), P01, P02, P04, P05, P08, P12, P16 (slot, worker, programs, health code), E36 (minimax refusal), M09, M11, F22. Unchecked judgement rules (B01 to B12, N04, O01, F-rules without check) are correctly unlabelled.

## Owner items (no change made)
1. V05 names a project path (`000-marketing/narration/tools/voicestudio/batch.py`) and M04 names `medusa-factory`. Allowed? If not, move the path to `skills/creative/voices.md` (skill session owns it) and rule says "the batch renderer named there".
2. `~/.claude/CLAUDE.md` (Settings > Instructions) still holds the 3.0.7 text (side-chat sentence under E32, E14 old wording). Paste the new template block after the coordinator bumps; run `install.mjs --doctor`.
3. E07 plain push: the yes is judgement only. A guard ask on `git push` to main would enforce it but blocks more (reverses Decided 2026-11-18).
4. `review.mjs` and `ste.mjs` stay in the README enforcer list though no rule cites them; drop if unwanted.
5. Candidates to mark judgement-only or retire if rarely hit: F22 (guard already denies non-dev migrate; E28 covers backup), E35 (a fact, not a rule; could live in the project CLAUDE.md).
