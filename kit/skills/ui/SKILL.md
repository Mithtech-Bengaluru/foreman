---
name: ui
description: Rules for screens - which approvals to run (wireframe, flow, UI review), TonalDepth only, and safe screen tests. Use before you add, change or test any screen, in any stack.
---

# ui

## Rules
<!-- kit-rules:ui:start -->
- U01: S: build. Ask for no approval and take no screenshots unless the user asks. M and L: get one approval, the wireframe. Write steps, roles, errors, and empty and loading states on it. Then build without more design questions. A swap to TonalDepth parts, and the small shifts it causes, needs no approval; show the pictures once, at the end. Check accessibility, light and dark, and mobile yourself; `node <kit>/scripts/screens.mjs` lists only what changed. A new flow, a removed function or a new page layout re-opens the approval.
- E25: Build every UI with the published TonalDepth packages (`@mithtech-bengaluru/tonaldepth-*`), all at one version. Never copy or fork its tokens, CSS or components. Use its tokens and its Select, Combobox and DropdownMenu. Use no raw colours, no outline-only depth and no native `<select>`. Put this rule in every UI brief.
- E26: Before a computer-use or Chrome test, move every monitor to an empty desktop (Mission Control). Never test over open windows. Built-in browser and simulator captures need no move. Put this rule in every GUI-test brief.
<!-- kit-rules:ui:end -->

If another design skill is loaded, E25 wins: use TonalDepth tokens only.

## Gotchas (from lessons)
<!-- kit-lessons:ui:start -->
- Search: before you build and when something fails, search the 21 lessons by topic: `rg -i '<topic>' <kit>/skills/ui/reference.md`.
<!-- kit-lessons:ui:end -->
