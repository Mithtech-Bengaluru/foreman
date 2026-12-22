# Frappe / ERPNext
- group: frappe
- skill: frappe-dev
- purpose: Where Frappe changes go and how they reach a site.

## F01
Name every new Mithtech app `framith_<name>` in snake_case. Show users only the product name: `framith_tradedeal` shows "Trade Deal". Rename an existing app only in a rename program (P17).
- title: Name new apps framith_

## F03
Apply E03 with the customer app `framith_<customer>`. It holds only that customer's Custom Fields, Property Setters, print formats, workspaces, fixtures and small overrides, and requires the generic apps. Never put a customer check in generic code or fork a generic app per customer.
- title: Keep one app per customer

## F19
Keep each app's settings in one Single Settings DocType. Hardcode no setting. Wrap user-facing strings in _(). Give each new DocType a naming series.
- title: Keep settings in one place

## F05
Apply E01 with these owners. ERPNext owns Company, Customer, Supplier, Item, Item Group, UOM, Price List, Employee, Address, Contact, Account, Cost Center, Warehouse and tax templates. HRMS, India Compliance and framith_ apps own their own masters. Use Link fields, and fetch_from for read-only display.
- title: Use the app that owns each master

## F06
Store no computed value unless a measured query is too slow. Then record why in the PR.
- title: Do not store what you can calculate

## F07
Extend before you create: Custom Fields, Property Setters, doc_events, override_doctype_class, hooks, standard reports, Workflows. Create a DocType only when you cannot extend one.
- title: Extend before you create

## F09
List every vendored app in `.claude/vendored.txt` as `apps/<app>/**`; the guard blocks edits there (E09). Every other app is OWN.
- title: List the apps nobody may edit
- ref: true

## F10
Make site-only changes freely while you work. Before production, package this task's changes in the owning app and test them on a fresh site: `<kit>/patterns/package-site-customisations.md`.
- title: Package site changes before production

## F12
Before you change an app without the `framith_` prefix, report what it holds and the risk. Change it only with an approved plan and a trial on a test site.
- title: Check an unknown app before you change it
- ref: true

## F13
Export Custom Fields and Property Setters as fixtures filtered by module. Blanket fixtures overwrite other apps.
- title: Export only your own fields
- check: check-changed.mjs (report only)

## F14
Put data changes in idempotent patches listed in patches.txt.
- title: Change data with safe patches

## F15
Query with frappe.qb, or get_all with explicit fields. Never concatenate SQL. Apply B10: no get_doc in a loop. Prefer db.get_value, bulk operations and idempotent frappe.enqueue jobs. Cache hot reads. Add search_index to filtered fields.
- title: Write fast and safe queries
- check: check-changed.mjs (Frappe Semgrep rules, report only)

## F16
Apply B02 in every whitelisted method: check permission on the record the caller names, not only the role. Use ignore_permissions only with a comment that says why. Use roles and User Permissions, never hardcoded users.
- title: Check permission on every record

## F17
Never write GL or stock ledger entries by hand; use the ERPNext controllers.
- title: Let ERPNext write the ledgers

## F20
Make apps distributable: required_apps, a version branch, README, CHANGELOG, semver, and clean after_install and before_uninstall hooks.
- title: Make apps easy to install
- ref: true

## F21
Apply E06 with a test class for every DocType you change. Use the test base class the app already uses (`IntegrationTestCase` in Frappe 16).
- title: Test every DocType you change

## F22
Migrate only on dev and test sites (E28). Migrate the `dev` site only from the bench checkout. A site recorded as `client` holds real data: get the user's yes before each write.
- title: Migrate only dev and test sites
- check: guard

## F25
Keep a generic app on a feature branch. Merge it only when you have built and tested every requirement ID in its approved spec. This is the exception to E32.
- title: Merge a generic app only when complete
- ref: true

## F26
Run one bench; add a second only for a release rehearsal. Keep the protected site, one dev site and two pool test sites. Give a task that changes the schema, or runs beside another, its own scratch site. Use `node <kit>/scripts/sites.mjs` to create it and its users. Delete it and its archive copy when the task ends. Ask the user for none of this. Record each copy of client data as `client`. Delete an unrecorded or `client` site only with the user's yes.
- title: One bench, few sites
- why: 45 sites piled up on one bench with no owner or purpose, and sessions sharing one site undid each other's rows.
- check: guard (asks before a drop, restore or reinstall unless sites.mjs made the site)

## F27
Before you plan an M or L task on a Frappe app (ERPNext and HRMS included), run `node <kit>/scripts/frappe-docs.mjs search <term>`, then read only its pages with `get <url>`. Never plan from memory. Skip this for S. Name the pages and the installed Frappe version in the plan. If core or an installed app has the feature, reuse it (E01). If docs.frappe.io is unreachable, use the bench source and say so.
- title: Read the Frappe docs before you plan
- why: A session planned its own AI agent layer. It did not know Frappe 16.60 ships Flow, and it confused Flow with our flow engine app.

## F28
Never call `frappe.init` or connect by hand. Run probes only under `run-tests`, and count the rows before and after.
- title: Do not connect to a site by hand
- why: Probes outside the test runner left rows on test sites.
- check: check-changed.mjs (report only)

## F29
Each month, and sooner for a security fix, offer to update Frappe, the bench CLI and every third-party app to the latest stable release. Never update without the user's yes. Follow `<kit>/patterns/bench-update.md`.
- why: Updates waited until something broke, and an update changes every site on the bench.
- check: guard (asks before bench update); session-start (old release reminder)
- ref: true
