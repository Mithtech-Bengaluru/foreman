# TonalDepth screen generator: prompt to make it cover everything
Saved 2026-12-15. Owner: "the screen generator just has to be extensive and cover everything", phones and other devices included. Paste it into a session opened in the `tonaldepth` repo. It extends the approved plan (`docs/programs/screen-generator/plan.md`, branch `air/screen-generator-plan-df2108`) and the merged screens program (`feat/tonaldepth-screens`).

```text
TONALDEPTH SCREEN GENERATOR: COVER EVERYTHING
Route: architecture
Floor: contracts
Size: L (orchestrate skill)

I am the owner. The approved screen generator plan covers web pages in React and Vue for list, form, detail, list-detail, settings, dashboard, wizard, mobile list and POS. I want it to cover every screen our apps need, on every device: phones, tablets, desktops, kiosks and POS terminals. This is a planning pass: update the plan, build nothing until I approve it. Keep every approved decision and id; record new decisions with dates.

Step 1. Gap check. For every item below, say: COVERED (where in the plan), EXTEND (what changes), NEW (unit, wave, package), or OUT (why). An item stays OUT only with my yes. Show it as one table.

A. Platforms and renderers
1. React and Vue (planned).
2. Plain JavaScript or Web Components, no build step (for Frappe Desk pages, Payload admin, static tools and any page without a framework).
3. React Native (iOS and Android).
4. Flutter (iOS, Android, desktop).
5. Tauri desktop and mobile (React in a webview: say what differs: safe areas, file access, window size).
6. Installable web app (PWA): manifest, install, offline shell.
7. One core resolver for all of them; a renderer only draws.

B. Page types (one approved template each)
1. Planned: list, form, detail, list-detail, settings, dashboard, wizard, mobile list, POS or kiosk.
2. Report: filters, group by, totals, pivot, chart, export (CSV, Excel, PDF), print.
3. Board (kanban), calendar and schedule, timeline and activity feed, tree (hierarchy), map with markers, Gantt.
4. Inbox, chat and comments; notifications centre.
5. Document and print layout (invoice, receipt, label; A4 and 58/80 mm thermal).
6. Sign in, sign up, reset password, OTP, consent; onboarding; profile and account.
7. Search results; file and media gallery; import and export wizard; bulk edit.
8. Approval and workflow page (states, transitions, who acts next); audit history.
9. Cart and checkout; quick entry dialog; compare view.
10. Error and system pages: 404, 403, 500, offline, maintenance, update required.
11. Public pages for customers (catalogue, booking, status tracking), with SEO.

C. Fields and parts
1. Every Frappe field type, child tables, nested tables, dynamic links, multi-select, tags, rating, colour, geolocation, signature, barcode and QR, attach and image with camera, rich text and code (G-07, G-15: revisit OUT), duration, currency with INR and lakh/crore format, phone with country code, address.
2. Virtual rows for 10,000+ rows (3c: revisit OUT).

D. Phones, tablets and other devices
1. Breakpoints: 360, 390, 768, 1024, 1440 px; portrait and landscape; split screen and foldables.
2. Touch targets at least 44 px; gestures (swipe actions, pull to refresh, long press); haptics.
3. Safe areas, notch, on-screen keyboard that never hides the focused field.
4. Bottom navigation, sheets instead of dialogs on phones, sticky action bars.
5. Device features through the data port or an app hook, never inside a renderer: camera, barcode scan, GPS, file picker, share sheet, biometrics, push notifications, deep links, printing (system and Bluetooth thermal).
6. Kiosk and POS: full screen, large touch, idle reset, cash drawer and printer hooks, customer display.
7. Slow and no network: offline queue, sync status, conflict screen (enterprise-core offline rules), low-data mode.

E. Behaviour in every template
1. States: loading, empty, error with Retry, denied, partial, offline, saving, saved.
2. Validation from the spec plus server error mapping onto fields.
3. Unsaved-changes guard, autosave drafts, undo, "changed by someone else" refusal.
4. Posted and cancelled documents read-only; money never edited after posting (enterprise-core).
5. Roles: page, action, field and row level; UI hides, the server enforces.
6. Multi-company or tenant switch; per-tenant brand within TonalDepth tokens.
7. Realtime updates and optimistic saves with rollback.
8. Attachments, comments, assignments, activity on any entity.
9. PII masking by role; no secret in a spec, URL or log.
10. Keyboard shortcuts and a command box; filters, sort and search kept in the address.

F. Language, format and access
1. Translations, RTL layout, plural rules.
2. Locale formats: dates, time zones, numbers, INR and other currencies.
3. WCAG 2.2 AA: screen readers, focus order, contrast in light and dark, reduced motion, text zoom to 200 %.

G. Sources (adapters write the entity file; nobody types fields twice)
1. Planned: Frappe meta, JSON Schema (Zod, OpenAPI, Rust via schemars).
2. Medusa (Zod and its API), Payload collection config, Go structs, Dart classes (Flutter), GraphQL, Prisma or Drizzle.
3. Spec versions with migrations; lint warns when an entity is stale.

H. Tooling for Claude and developers
1. JSON Schema for editor autocomplete; `td-screen new <type>` scaffolder; `td-screen lint`, `check`, `preview`.
2. A guide Claude reads to write a spec in one pass, with one example per page type.
3. Moving a hand-built page onto a spec, step by step.
4. Spec diff in review: what a change adds or removes on screen.

I. Checks
1. Pictures: light and dark at every breakpoint, all states, for every template.
2. Real devices: iOS simulator and Android emulator captures for React Native, Flutter and Tauri mobile.
3. Automated access checks (axe), overflow, clipping, contrast, focus.
4. A flow test made from the spec (open, fill, save, error, permission denied) against a test data port in the test suite only; no stub or mock in shipped code.
5. Performance budgets per template: first paint, bundle size per entry, 2,000 rows without freezing.

Step 2. Update the plan: placement per package (no new package without my yes, rule E03), contracts for any new renderer and the device hooks, waves and pilots (one pilot per platform and per new page type group), risks, token estimate per wave. Keep the waves 1 and 2 promise for kit 2.6.0 unless you show me why it must move.

Step 3. Show me in chat: the gap table, the plan diff, new spec examples, new packages proposed, the order of waves, risks, tokens. Then ask one question at a time, 2 to 4 options, recommended first.

Rules:
- Rule E25: published TonalDepth packages only, one version, tokens, Mithtech colours, subtle claymorphism, light and dark; no raw colours, no outline-only depth, no native <select>.
- ADR-0006: renderers never call a backend; adapters and the data port do.
- Templates are approved once (wireframe); a screen from an approved template needs only the screenshot check.
- No new dependency, push or publish without my yes in this chat.
```
