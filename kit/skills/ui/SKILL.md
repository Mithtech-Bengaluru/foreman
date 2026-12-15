---
name: ui
description: Rules for screens - which approvals to run (wireframe, flow, UI review), TonalDepth only, and safe screen tests. Use before you add, change or test any screen, in any stack.
---

# ui

## Rules
<!-- kit-rules:ui:start -->
- U01: Recommend approvals by size. S: before and after screenshots, no question. M: wireframe and software flow. L: those and a UI review (gate G2). The flow is Mermaid: screens, actions, states, roles, errors, empty, loading. The review checks TonalDepth, accessibility, light and dark, and mobile, with screenshots. Get the chosen approvals in that order, then build. A screen change re-opens only the affected approval.
- E25: Build every UI with the published TonalDepth packages (`@mithtech-bengaluru/tonaldepth-*`), all at one version. Never hand-copy or fork its tokens, CSS or components. Use its tokens, Mithtech colours, subtle claymorphism, light and dark modes. No raw colours, outline-only depth or native `<select>`: use Select, Combobox or DropdownMenu. Copy this rule into every UI brief.
- E26: Before a computer-use or Chrome test, move every monitor to an empty desktop (Mission Control); never test over open windows. Built-in browser and simulator captures need no move. Copy this rule into every GUI-test brief.
<!-- kit-rules:ui:end -->

## Gotchas (from lessons)
<!-- kit-lessons:ui:start -->
- Search: before you build and when something fails, search the 1 lessons by topic: `rg -i '<topic>' <kit>/skills/ui/reference.md`.
<!-- kit-lessons:ui:end -->
