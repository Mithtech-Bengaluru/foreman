# Prompt for the tonaldepth session: Foreman as a consumer of the screens program

Paste this in a Claude session in the `tonaldepth` repo.

> Route: architecture. Size: L (use the orchestrate skill). Read `docs/programs/screen-generator/plan.md`, `spec.md`, and the tonaldepth-screens program (`feat/tonaldepth-screens`, merged into one screens program by the owner). Add Foreman as a consumer. Change the plan only; build nothing before the owner approves the updated plan.
>
> **Foreman, in short.** The Mithtech kit's local app (`mithtech-kit/kit/foreman.mjs`, page in `kit/foreman/`). A Node server on 127.0.0.1 with a key per start; JSON API under `/api/*` (header `x-foreman: <key>`); plain JavaScript page, no build step, no framework. It serves TonalDepth CSS at `/td/` and already uses TonalDepth Select. Runs on macOS, Windows and Linux. Read its code for the facts below; do not change it.
>
> **Foreman's screens and the page type each needs:**
> | Screen | Page type | Notes |
> |---|---|---|
> | Home | dashboard | cards of counts, each with one action; per project when one is picked |
> | Work | list (cards or rows) | 150+ projects, filters that combine, search, sort, folded "quiet" rows, tags per row, one action per tag |
> | Instructions | list-detail | three sources never mixed; filters that combine; a view per type (rules editor, lessons table, memories merge, path-rule glob tester, hooks command tester); edit, move, retire, remove, Fix with a line diff preview and one undo |
> | What Claude reads here | detail | pick project and task; a split bar (kit / computer / project) and token counts |
> | Suggestions | inbox (new) | tabs with counts (ideas, lesson proposals, batch fixes); cards with effects (time, tokens, load), Accept / Not now / Copy for Claude |
> | Workflow | detail | ordered steps per size, who each step waits for, a link to its rule |
> | AI and models | settings | toggles per use, model and effort per kind of work, validation errors per field |
> | Analytics | dashboard (new) | filters (project, period); bar lists, tables, KPI lines; "before and after a change" with a picker and a two-column table |
> | Scripts and tools | list | run a listed script, stream its output |
> | Clean up | list with selection | tick items, nothing ticked by default, one remove with a copy kept, undo |
>
> **Cover all of these in the plan:**
> 1. A `dashboard` page type in the spec: KPI tiles, bar lists, charts, tables, a filter row, cards with one action, and a compare block (before and after). Reuse `DashboardPage`, `KpiCard`, `ChartCard` and `core/analytics/dashboard.mjs`.
> 2. An `inbox` pattern (tabs with counts over one list of cards with actions), or say why list covers it.
> 3. A renderer for plain JavaScript pages with no build step, beside React and Vue, using the same core resolver. Do the reuse check (E01) and say where it goes and why (E03); no new package without the owner's yes.
> 4. A data port over a local JSON API with a key header (Foreman's `/api/*`), as an adapter like `frappeSource`; ADR-0006 stays: renderers never call a backend.
> 5. Actions with a preview and one undo (line diff: removed, added), a typed confirm for a safety item, and a refusal when the file changed since the preview.
> 6. Filters that combine, search, sort, saved in the address, and a "Go to" box (Ctrl or Cmd K).
> 7. States on every page type: loading, empty, error with Retry, denied, partial (some cards fail, others show).
> 8. Large lists: 2,000+ rows without freezing (paging or folding; say which).
> 9. Light and dark, keyboard-only use, screen readers, windows down to 390 px. These are untested in Foreman today.
> 10. Rule E25: published TonalDepth packages only, one version, tokens, no raw colours, no outline-only depth, no native `<select>`.
> 11. A Foreman pilot: which screen first (proposal: Analytics) and the wave it lands in. The pilot itself runs in a mithtech-kit session, not here.
> 12. Picture checks: Foreman's pages in the screen check, light and dark, 1100 and 390 px.
>
> **Limits.** No new dependency without the owner's yes. No publish without the owner's yes. No change in the mithtech-kit repo from this session. Keep ids and approved decisions in the plan; record new owner decisions with dates.
>
> **Show the owner, in one approval request:** the plan diff; the new spec examples (dashboard, inbox); placement of the plain-JavaScript renderer and the port adapter; waves and pilots; open questions, one at a time, with 2 to 4 options, recommended first; a token estimate.
