# TonalDepth screen generator: prompt to start the program
Saved 2026-12-15 from the side chat "btw: Build process optimization". Not started. Paste it into a session opened in the `tonaldepth` repo.
Why: the owner asked why plain Frappe builds faster than TonalDepth, and whether TonalDepth can write screens "not doctype but for other screens etc."

```text
TONALDEPTH SCREEN GENERATOR
Route: architecture
Floor: contracts

I am the owner. Plan a TonalDepth program that writes app screens from a short spec, the way Frappe Desk writes forms from a DocType. It must work for every stack, not only Frappe. This is a planning pass: build nothing until I approve the plan.

Goal:
- A simple feature needs only a screen spec and the backend. No hand-built pages.
- Build speed for simple features comes close to plain Frappe.

Scope:
1. Screen spec: a short JSON or TS file. It names the page type, entity schema, fields, actions, roles and permissions. No layout code.
2. Page templates: list, detail, form, list-detail, settings, dashboard, wizard, POS or kiosk, mobile list. Each template has light and dark modes, mobile, loading, empty and error states.
3. Schema renderers: SchemaForm, SchemaTable, SchemaDetail. Build them on a neutral schema, the field map and existing components.
4. Adapters, one per source: Frappe meta (in tonaldepth-frappe), Zod or JSON Schema (Next.js, Medusa), OpenAPI, and Rust types (typeshare or serde).
5. Escape hatch: a slot or override per field, section and page.
6. Child tables, conditional fields (depends_on style), read-only and per-role visibility.
7. A screen check: lint the spec, render each template in both themes and at mobile width, and take screenshots.

Do this:
1. Check reuse first: frappe-gaps G-01 to G-16, field-map.mjs, ADR-0006, framith-lib, existing components. Say what exists, what extends and what is new.
2. Order the dependencies: G-02 typed field, G-03 Link picker, G-05 data table, G-06 data layer before the renderers. Say which of these are already done.
3. Propose the spec format with one example per page template.
4. Propose package placement: core, vue, react, frappe, and any new package (needs my approval).
5. List the apps that adopt first: one Frappe app, one Next.js or Medusa app, one Rust/Tauri app. Name a pilot screen for each.
6. Give token estimates per wave, and the plan as a table: unit | wave | owned files | route | tokens.
7. Show me in chat the reuse check, the spec format, the wave plan and the risks. Then ask: Correct / Change something.

Rules for this work:
- Follow the kit: size L, restate first, one question at a time.
- Keep ADR-0006: components never call Frappe or any backend. Only adapters know the source.
- Build every UI with TonalDepth: its tokens, Mithtech colours, subtle claymorphism, light and dark modes. Use no raw colours and no outline-only depth. Never use a native <select>: use the TonalDepth Select, Combobox or DropdownMenu.
- Add no new dependency without my approval.
- Do not push or publish until I say yes in this chat.

Related rule change (the kit repo handles it; note it only): approve each page template once. A screen built from a template needs only a screenshot check. A custom screen keeps the full approvals.
```
