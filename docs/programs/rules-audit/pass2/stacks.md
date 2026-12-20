# Pass 2: stacks (medusa, nextjs, rust, other)

Result: the 3.0.8/3.0.9 audit already applied almost every item in this set. Three small text fixes remain; they are in this commit.

## Checked (all still true; `ste.mjs` reports 0 sentences over limit in rules, lessons, patterns)
- Rules M01, M03, M04, M05, M06, M08, M09, M10, M11, N04, R01, R02, R05, O01: text matches code. `check:` labels present where an enforcer exists (M09 guard, M10/R01/R02/R05 check-changed, M11 guard). M01, M03-M06, M08, N04, O01 are judgement rules, no check.
- Skills medusa-dev, nextjs-js, rust-dev, other-stack: already trimmed (M03, M04, M09 `plugin:db:generate`, O01). No change; word counts not grown.
- Patterns medusa-admin-widget, medusa-link-core-model, marketing-content-tracking: current; no change.
- Templates: Medusa, web, Rust, generic, STATUS, approvals, tracker, pack, brief: no stale text (web template already has the N03 formatter/a11y line).
- Lesson merges and retirements from B.md section 4 are done (NG11, NG13, RG04, OG01, OG09, OG06, OG11-OG16 gone; RG03/RG12/RG15 in enterprise, RG09/OG26 in parallel, RG10 in ui, OG10 in creative).

## Changed
- `docs/using-the-kit.md`: lessons "name the project" now "name the stack, never a customer or project" (decision 2026-12-20); Medusa migration row adds "production blocked" (guard.mjs:297).
- `kit/lessons/rust.md` RG11: "the Mac (load ~9)" to "the machine (load about 9)" (machine word); skill reference regenerated.

## Moves to list (not done; owned by others)
- Game, audio, 3D, single-project lessons (project-level note, not the kit): NG25, NG28, NG29, NG30, NG32, NG31, OG05, OG19, OG20, OG21, OG22, OG23.
- Screen lessons still in nextjs.md: none found (moved to ui.md already).
- OG17 (Infisical newline) and OG25 (two Chrome browsers) are tool lessons, not Go/Flutter/Python/TDL/Docker: candidates for a tools lesson file.

## Owner items
1. Lessons `source:` values still name no customers in my files ("a web app", "an app", "inbox"): OK. Decide whether OG25/OG17 get a new tools lesson file.
2. other-stack description names Tally TDL and Docker/k3s, but no rule or lesson covers TDL; keep or cut the claim.
3. Generated skill line says "search the 1 lessons" (grammar); fix in `rules.mjs` generator (core session owns it).
4. Medusa B12 (`mithusa-gst-india` vs "Medusa never recalculates statutory tax") is in the enterprise set, not mine.
