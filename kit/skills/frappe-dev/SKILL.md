---
name: frappe-dev
description: Rules for Frappe, ERPNext, HRMS and India Compliance work, framith_ apps and benches. Use for any change in a Frappe app or site (DocTypes, Custom Fields, hooks, controllers, reports, print formats, fixtures, patches).
---

# frappe-dev

## Before building (G0, every size)
1. Grep the index, never DocType JSON: `rg -i '<term>' .claude/index/frappe.txt` (bench root or app repo). Missing or stale index: `node <kit>/index.mjs`.
2. Grep the catalogue: `rg -i '<term>' <kit>/../catalog/`.
3. Check the masters of rule F05, read the current docs (F27), then apply rule E01.
4. Run `node <kit>/dupcheck.mjs` before every commit.

## Placement
The customer app name comes from the local config `customerApps`; else propose one.

## Site-only customisations
`node <kit>/driftcheck.mjs <site>` lists Custom Fields, Property Setters, Server/Client Scripts, Print Formats, Reports and Workspaces that live in no app, with a suggested app. Then apply rules F10, F11 and F13. Pattern: `<kit>/patterns/package-site-customisations.md`.

## Gate
- While building, after a change to a DocType, report, print format, page, workspace or fixture: `node <kit>/scripts/dev-sync.mjs --site <dev-site>`. It loads only the changed documents. Exit 4 means a full migrate is needed.
- Tests: `node <kit>/scripts/test-changed.mjs --site <dev-site>`. In a worktree, or for a full gate: `bench --site <dev-site> run-tests --app <app> [--module <module>]`.
- Full migrate: for patches, new apps, install hooks, the gate and production only: `bench --site <dev-site> migrate`. A local dev site needs no backup first (E28).
- Build: `bench build --app <app>`.

## Rules
<!-- kit-rules:frappe:start -->
- F01: Name every Mithtech app `framith_<name>` (snake_case). Show users only the product name: `framith_tradedeal` shows "Trade Deal" in app_title, labels, page titles and the README.
- F03: Apply E03 with: only that customer's Custom Fields, Property Setters, print formats, workspaces, fixtures and small overrides go in the customer app `framith_<customer>`, which lists the generic apps in required_apps. Never put a customer check in generic code, and never fork a generic app per customer.
- F19: Keep each app's settings in one Single Settings DocType; hardcode nothing. Wrap user-facing strings in _(). Use naming series.
- F05: Apply E01 with these owners: Company, Customer, Supplier, Item, Item Group, UOM, Price List, Employee, Address, Contact, Account, Cost Center, Warehouse, tax templates, and the masters of HRMS, India Compliance and our framith_ apps. India Compliance has `gstin`; customer_wallet exists. Use Link fields, and fetch_from for read-only display.
- F06: Store no computed value unless a measured query is too slow. Then record why in the PR.
- F07: Extend before you create: Custom Fields, Property Setters, doc_events, override_doctype_class, hooks, standard reports, Print Designer, Workflows. Create a DocType only when nothing can be extended.
- F10: Make site-only changes (Custom Fields, Property Setters, Server and Client Scripts, Customize Form) freely while you work. Before production, package the ones this task made in the owning app: fields in fixtures (F13) or install and patch code, server logic in controllers, hooks and API files, client logic in doctype_js. Test them on a fresh site.
- F13: Export Custom Fields and Property Setters as fixtures filtered by module. Blanket fixtures overwrite other apps.
- F14: Put data changes in idempotent patches listed in patches.txt.
- F15: Query with frappe.qb, or with get_all and explicit fields. Prefer db.get_value, bulk operations, idempotent frappe.enqueue jobs, frappe.cache and search_index on filtered fields. Never concatenate SQL, and never call get_doc inside a loop.
- F16: Apply B02 in every whitelisted method. Use ignore_permissions only with a comment that says why. Use roles and User Permissions, never hardcoded users. Respect company filters.
- F17: Never write GL or stock ledger entries by hand; use the ERPNext controllers. Respect submit, cancel and amend, accounting dimensions and fiscal years.
- F21: Apply E06 with FrappeTestCase tests for every DocType you touch.
- F22: Migrate only on dev and test sites (E28).
- F23: Run `bench build --app <app>` only for the app you changed.
- F26: Reuse one demo or dev site. Create a new site only when the work conflicts with what is on it, or for a program (P04).
- F27: Before you plan an M or L task on Frappe, ERPNext, HRMS or another Frappe app, read the current official docs for the feature. Never plan a Frappe feature from memory. Skip this for S. Run `node <kit>/scripts/frappe-docs.mjs search <term>`: it lists same-name apps and core folders on the bench, then matching docs pages. Read only those pages with `get <url>`, once per session. Name the pages and the installed Frappe version in the plan. If core or an installed app has the feature or the same name, reuse it (rule E01) and say how ours differs. If docs.frappe.io is unreachable, use the bench source and say so.
- F28: Never call `frappe.init` or connect by hand. Run probes only under `run-tests`, and count the rows before and after.
- More: 6 rare rules in `reference.md` in this skill folder (F09, F11, F12, F20, F24, F25). Read it when the task touches them.
<!-- kit-rules:frappe:end -->

## Gotchas (from lessons)
<!-- kit-lessons:frappe:start -->
- Search: before you build and when something fails, search the 88 lessons by topic: `rg -i '<topic>' <kit>/skills/frappe-dev/reference.md`.
<!-- kit-lessons:frappe:end -->
