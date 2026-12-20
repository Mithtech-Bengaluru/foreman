# Pass 2: lessons audit (2026-12-20)

Scope: `kit/lessons/*.md`, 9 files, 150 lessons (was 152). Pass 1 (3.0.8/3.0.9) had already applied B.md sections 3 and 4: merges, 22 retirements, moves to ui/enterprise/parallel/creative, STE rewording (all lesson sentences now pass `ste.mjs` limits when checked per sentence), FG43/FG68 machine words. Not re-done. The Search line counts in each skill come from the generator and match the files.

## Changes
- FG04: absorbs FG52 (acting-user fields, test proof, Frappe 16 owner change). FG52 retired.
- FG69: absorbs FG11 (positive control in hook tests). FG11 retired.
- FG21: removed an upstream package name and version.
- FG24: cut an unclear sentence; "The India Compliance voucher..." now states one cause.
- FG29: first sentence was not an instruction; now "Run run-tests under env -u...".
- FG42: removed a project name.
- FG78: removed a project term ("Lost rules").
- RG11: removed machine word ("the Mac", load figure).
- RG14, NG20, NG34, OG03: dangling "such/those/that/them" replaced by the named thing.
- OG07 moved other.md to frappe.md (same id; it is the release-window lesson cited by `patterns/frappe-release-window.md`). Lesson moves keep their id: `rules.mjs move` handles rules only.
- All `source:` values are now a stack id (`frappe`, `nextjs`, `rust`, `other`, `enterprise`, `medusa`) or `inbox`; the kit's own lessons use `kit`. Before: free text such as "a Frappe customer app", "two-macs", "foreman", "kit pilot". For moved lessons the source is the stack where the lesson arose (FG/NG/OG/RG prefix). Lessons from customer apps stay `inbox`.

## Checked, no change
- Every lesson is an instruction plus one cause; none is a story. Duplicates checked: FG09/FG27, FG34/FG36/FG51, NG27/OG17 differ in cause and fix.
- Lessons cited by the release-window pattern (FG21, FG22, FG31, FG32, FG37, FG88, OG07) stay: the pattern points at them.
- Not re-verified against upstream docs (check at the next major upgrade): FG06 (Frappe 16), FG39 and FG40 (HRMS 16), NG22 (Node 26), NG35 (Expo 58), RG02 (Android API 37), RG07 (Ory v26).

## Owner items
1. Single-project game, 3D, audio and graphics lessons: NG25, NG28 to NG32, OG05, OG19 to OG23. Valid but narrow; they cost words in other-stack and nextjs-js references. Choose: keep, move to a new "games and 3D" lesson group, or retire.
2. OG10 (video folder) says "Owner rule". It is a rule, not a lesson. Hand it to the rules audit: add as a creative-group rule, then retire the lesson.
3. Machine-bound wording kept on purpose: FG15 (nvm, ssh), FG17 (launchd), FG57 and FG63 (external drive). Say if the kit should drop macOS-specific lessons.
4. Lesson moves keep ids. Decide whether `rules.mjs move` should also move lessons and keep `was`.
5. `ste.mjs` still reads bullets only, so lesson text is unchecked by the tool (a per-sentence check found 0 breaks). Report-only change from B.md section 5 item 7; belongs to the rules or hooks session.
