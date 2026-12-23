---
name: frappe-dev
description: Rules for Frappe, ERPNext, HRMS and India Compliance work, framith_ apps and benches. Use for any change in a Frappe app or site (DocTypes, Custom Fields, hooks, controllers, reports, print formats, fixtures, patches).
---

# frappe-dev

## Before building (G0, every size)
1. Grep the index, never DocType JSON: `rg -i '<term>' .claude/index/frappe.txt`. Stale: `node <kit>/index.mjs`.
2. Grep the catalogue: `rg -i '<term>' <kit>/../catalog/`.
3. Check the masters of F05, read the docs (F27, M and L), then apply E01.
4. Run `node <kit>/dupcheck.mjs` before every commit.

## Placement
The customer app name comes from the local config `customerApps`; else propose one.

## Site-only customisations
`node <kit>/driftcheck.mjs <site>` lists customisations that live in no app, with a suggested app. Then apply F10 and F13.

## Gate
- After a change to a DocType, report, print format, page, workspace or fixture, run `node <kit>/scripts/dev-sync.mjs --site <dev-site>` in the bench checkout. Exit code 4: run a full migrate.
- Tests (E06): `node <kit>/scripts/test-changed.mjs`; name no site, it takes a free one from the pool. In a worktree it prints the command that tests your own code; a plain `bench run-tests` there tests the bench's copy. Full gate: `bench --site <dev-site> run-tests --app <app>`.
- Full migrate (patches, new apps, install hooks), dev and test sites only (F22): `bench --site <dev-site> migrate`.
- Build only the app you changed: `bench build --app <app>`.

## Rules
<!-- kit-rules:frappe:start -->
- F01: Name every new Mithtech app `framith_<name>` in snake_case. Show users only the product name: `framith_tradedeal` shows "Trade Deal". Rename an existing app only in a rename program (P17).
- F03: Apply E03 with the customer app `framith_<customer>`. It holds only that customer's Custom Fields, Property Setters, print formats, workspaces, fixtures and small overrides, and requires the generic apps. Never put a customer check in generic code or fork a generic app per customer.
- F19: Keep each app's settings in one Single Settings DocType. Hardcode no setting. Wrap user-facing strings in _(). Give each new DocType a naming series.
- F05: Apply E01 with these owners. ERPNext owns Company, Customer, Supplier, Item, Item Group, UOM, Price List, Employee, Address, Contact, Account, Cost Center, Warehouse and tax templates. HRMS, India Compliance and framith_ apps own their own masters. Use Link fields, and fetch_from for read-only display.
- F06: Store no computed value unless a measured query is too slow. Then record why in the PR.
- F07: Extend before you create: Custom Fields, Property Setters, doc_events, override_doctype_class, hooks, standard reports, Workflows. Create a DocType only when you cannot extend one.
- F10: Make site-only changes freely while you work. Before production, package this task's changes in the owning app and test them on a fresh site: `<kit>/patterns/package-site-customisations.md`.
- F13: Export Custom Fields and Property Setters as fixtures filtered by module. Blanket fixtures overwrite other apps.
- F14: Put data changes in idempotent patches listed in patches.txt.
- F15: Query with frappe.qb, or get_all with explicit fields. Never concatenate SQL. Apply B10: no get_doc in a loop. Prefer db.get_value, bulk operations and idempotent frappe.enqueue jobs. Cache hot reads. Add search_index to filtered fields.
- F16: Apply B02 in every whitelisted method: check permission on the record the caller names, not only the role. Use ignore_permissions only with a comment that says why. Use roles and User Permissions, never hardcoded users.
- F17: Never write GL or stock ledger entries by hand; use the ERPNext controllers.
- F21: Apply E06 with a test class for every DocType you change. Use the test base class the app already uses (`IntegrationTestCase` in Frappe 16).
- F22: Migrate only on dev and test sites (E28). Migrate the `dev` site only from the bench checkout. A site recorded as `client` holds real data: get the user's yes before each write.
- F26: Run one bench; add a second only for a release rehearsal. Keep the protected site, one dev site and two pool test sites. Give a task that changes the schema, or runs beside another, its own scratch site. Use `node <kit>/scripts/sites.mjs` to create it and its users. Delete it and its archive copy when the task ends. Ask the user for none of this. Record each copy of client data as `client`. Delete an unrecorded or `client` site only with the user's yes.
- F27: Before you plan an M or L task on a Frappe app (ERPNext and HRMS included), run `node <kit>/scripts/frappe-docs.mjs search <term>`, then read only its pages with `get <url>`. Never plan from memory. Skip this for S. Name the pages and the installed Frappe version in the plan. If core or an installed app has the feature, reuse it (E01). If docs.frappe.io is unreachable, use the bench source and say so.
- F28: Never call `frappe.init` or connect by hand. Run probes only under `run-tests`, and count the rows before and after.
- More: 5 rare rules in `reference.md` in this skill folder (F09, F12, F20, F25, F29). Read it when the task touches them.
<!-- kit-rules:frappe:end -->

## Gotchas (from lessons)
<!-- kit-lessons:frappe:start -->
- Search: before you build and when something fails, search the 71 lessons by topic: `rg -i '<topic>' <kit>/skills/frappe-dev/reference.md`.
<!-- kit-lessons:frappe:end -->
