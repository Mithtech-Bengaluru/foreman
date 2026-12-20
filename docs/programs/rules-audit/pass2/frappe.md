# Pass 2: Frappe and enterprise set (2026-12-20)

## State found
- Pass-1 rule rewrites (F01 to F28, B09), the F11/F23/F24/B13 retirements, lesson merges and the 69 STE fixes were already applied: `ste.mjs` shows 0 lesson hits (72 Frappe lessons, 8 enterprise).
- Checked against code: `dev-sync.mjs` exit 4, `test-changed.mjs --site`, `driftcheck.mjs`, `dupcheck.mjs`, `frappe-docs.mjs`, `check-changed.mjs` (F13, F15, F28 labels), `guard.mjs` (F22, vendored.txt), `customerApps` in `install.mjs`. All exist.

## Changed
- F27 why: 26 words to two short sentences.
- frappe-dev Gate: "Full migrate ... production only" contradicted F22; now "dev and test only, F22". Skill is 735 words, as before.
- FG42: removed project name "FlowMentor".
- Patterns: package-site-customisations step 4 (word "via", 23-word sentence), rename-across-apps step 6 (24 words).

## Owner items (no change made)
1. B03 says "never floats for quantities"; ERPNext uses Float fields and `flt()`. Proposed text in findings/B.md.
2. B12 vs the `mithusa-gst-india` plugin: confirm whether Medusa computes GST at checkout.
3. FG15 pins "Node 24"; FG39, FG40, FG06 are Frappe 16 specific: re-check at the next major upgrade.
4. Lesson `source:` values: 56 say "a Frappe customer app", 17 "inbox"; none name customers. Fine.
5. Possible new report-only checks: F16 (whitelist without permission check), F14 (patch not in patches.txt). Not added.
