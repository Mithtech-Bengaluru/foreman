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
`node <kit>/driftcheck.mjs <site>` lists Custom Fields, Property Setters, Server/Client Scripts, Print Formats, Reports and Workspaces that live in no app, with a suggested app. Then apply rules F10 and F13, and follow the pattern. Pattern: `<kit>/patterns/package-site-customisations.md`.

## Gate
- While building, after a change to a DocType, report, print format, page, workspace or fixture: `node <kit>/scripts/dev-sync.mjs --site <dev-site>`. It loads only the changed documents. Exit code 4: run a full migrate.
- Tests: `node <kit>/scripts/test-changed.mjs --site <dev-site>`. In a worktree, or for a full gate: `bench --site <dev-site> run-tests --app <app> [--module <module>]`.
- Full migrate: for patches, new apps, install hooks, the gate and production only: `bench --site <dev-site> migrate`. A local dev site needs no backup first (E28).
- Build only the app you changed: `bench build --app <app>`.

## Rules
<!-- kit-rules:frappe:start -->
- F01: Name every new Mithtech app `framith_<name>` in snake_case. Show users only the product name. Example: `framith_tradedeal` shows "Trade Deal" in app_title, labels, page titles and the README. Rename an existing app only in a rename program (P17).
- F03: Apply E03 with the customer app `framith_<customer>`. It holds only that customer's Custom Fields, Property Setters, print formats, workspaces, fixtures and small overrides. Its required_apps lists the generic apps. Never put a customer check in generic code. Never fork a generic app per customer.
- F19: Keep each app's settings in one Single Settings DocType. Hardcode no setting. Wrap user-facing strings in _(). Give each new DocType a naming series.
- F05: Apply E01 with these owners. The owners are ERPNext for Company, Customer, Supplier, Item, Item Group, UOM, Price List, Employee, Address, Contact, Account, Cost Center, Warehouse and tax templates. HRMS, India Compliance and our framith_ apps own their own masters. Use Link fields, and fetch_from for read-only display.
- F06: Store no computed value unless a measured query is too slow. Then record why in the PR.
- F07: Extend before you create: Custom Fields, Property Setters, doc_events, override_doctype_class, hooks, standard reports, Print Designer, Workflows. Create a DocType only when you cannot extend one.
- F10: Make site-only changes (Custom Fields, Property Setters, Server and Client Scripts, Customize Form) freely while you work. Before production, package this task's changes in the owning app, and test them on a fresh site. Steps: `<kit>/patterns/package-site-customisations.md`.
- F13: Export Custom Fields and Property Setters as fixtures filtered by module. Blanket fixtures overwrite other apps.
- F14: Put data changes in idempotent patches listed in patches.txt.
- F15: Query with frappe.qb, or with get_all and explicit fields. Never concatenate SQL. Apply B10: never call get_doc inside a loop. Prefer db.get_value, bulk operations and idempotent frappe.enqueue jobs. Cache hot reads with frappe.cache. Add search_index to filtered fields.
- F16: Apply B02 in every whitelisted method: check permission on the record the caller names, not only the role. Use ignore_permissions only with a comment that says why. Use roles and User Permissions, never hardcoded users. Respect company filters.
- F17: Never write GL or stock ledger entries by hand; use the ERPNext controllers. Respect submit, cancel and amend, accounting dimensions and fiscal years.
- F21: Apply E06 with a test class for every DocType you change. Use the test base class the app already uses (`IntegrationTestCase` in Frappe 16).
- F22: Migrate only on dev and test sites (E28).
- F27: Before you plan an M or L task on a Frappe app (ERPNext and HRMS included), search the current official docs. Run `node <kit>/scripts/frappe-docs.mjs search <term>`. Read only its pages, with `get <url>`. Never plan a Frappe feature from memory. Skip this for S. Name the pages and the installed Frappe version in the plan. If core or an installed app has the feature, reuse it (E01) and say how ours differs. If docs.frappe.io is unreachable, use the bench source and say so.
- F28: Never call `frappe.init` or connect by hand. Run probes only under `run-tests`, and count the rows before and after.
- More: 5 rare rules in `reference.md` in this skill folder (F09, F12, F20, F25, F26). Read it when the task touches them.
<!-- kit-rules:frappe:end -->

## Gotchas (from lessons)
<!-- kit-lessons:frappe:start -->
- Search: before you build and when something fails, search the 72 lessons by topic: `rg -i '<topic>' <kit>/skills/frappe-dev/reference.md`.
<!-- kit-lessons:frappe:end -->
