# Frappe / ERPNext
- group: frappe
- skill: frappe-dev

## F01
Name every Mithtech app `framith_<name>` (snake_case). Show users only the product name: `framith_tradedeal` shows "Trade Deal" in app_title, labels, page titles and the README.

## F03
Apply E03 with: only that customer's Custom Fields, Property Setters, print formats, workspaces, fixtures and small overrides go in the customer app `framith_<customer>`, which lists the generic apps in required_apps. Never put a customer check in generic code, and never fork a generic app per customer.

## F19
Keep each app's settings in one Single Settings DocType; hardcode nothing. Wrap user-facing strings in _(). Use naming series.

## F05
Apply E01 with these owners: Company, Customer, Supplier, Item, Item Group, UOM, Price List, Employee, Address, Contact, Account, Cost Center, Warehouse, tax templates, and the masters of HRMS, India Compliance and our framith_ apps. India Compliance has `gstin`; customer_wallet exists. Use Link fields, and fetch_from for read-only display.

## F06
Store no computed value unless a measured query is too slow. Then record why in the PR.

## F07
Extend before you create: Custom Fields, Property Setters, doc_events, override_doctype_class, hooks, standard reports, Print Designer, Workflows. Create a DocType only when nothing can be extended.

## F09
Classify every app as OWN or VENDORED in `.claude/vendored.txt`.
- ref: true

## F10
Make site-only changes (Custom Fields, Property Setters, Server and Client Scripts, Customize Form) freely while you work. Before production, package the ones this task made in the owning app: fields in fixtures (F13) or install and patch code, server logic in controllers, hooks and API files, client logic in doctype_js. Test them on a fresh site.

## F11
For site-only changes that existed before the task, suggest an app for each, with the reason. Move nothing without approval, and never in bulk. Remove the database copy only after a tested move and a yes.
- ref: true

## F12
Before you change an older app without the `framith_` prefix, report its contents and the risk. Change it only with an approved plan, a backup and a trial on a site copy.
- ref: true

## F13
Export Custom Fields and Property Setters as fixtures filtered by module. Blanket fixtures overwrite other apps.

## F14
Put data changes in idempotent patches listed in patches.txt.

## F15
Query with frappe.qb, or with get_all and explicit fields. Prefer db.get_value, bulk operations, idempotent frappe.enqueue jobs, frappe.cache and search_index on filtered fields. Never concatenate SQL, and never call get_doc inside a loop.

## F16
Apply B02 in every whitelisted method. Use ignore_permissions only with a comment that says why. Use roles and User Permissions, never hardcoded users. Respect company filters.

## F17
Never write GL or stock ledger entries by hand; use the ERPNext controllers. Respect submit, cancel and amend, accounting dimensions and fiscal years.

## F20
Make apps distributable: required_apps, a version branch, README, CHANGELOG, semver, and clean after_install and before_uninstall hooks.
- ref: true

## F21
Apply E06 with FrappeTestCase tests for every DocType you touch.

## F22
Migrate only on dev and test sites, after a backup (E28). The guard enforces both.
- check: guard

## F23
Run `bench build --app <app>` only for the app you changed.

## F24
Run the drift check (`node <kit>/driftcheck.mjs <site>`) before every production release and weekly on live customer sites.
- ref: true

## F25
Keep a generic app on a feature branch until every requirement ID in its approved spec is built and tested. This is the exception to E32.
- ref: true

## F26
Reuse one demo or dev site. Create a new site only when the work conflicts with what is on it, or for a program (P04).
- why: Each extra site costs disk, setup time and a place for stale data.

## F27
Before you plan or build on Frappe, ERPNext, HRMS or another Frappe app, read the current official docs for the feature. Never plan a Frappe feature from memory. Run `node <kit>/scripts/frappe-docs.mjs search <term>`: it lists same-name apps and core folders on the bench, then matching docs pages. Read only those pages with `get <url>`, once per session. Name the pages and the installed Frappe version in the plan. If core or an installed app has the feature or the same name, reuse it (rule E01) and say how ours differs. If docs.frappe.io is unreachable, use the bench source and say so.
- why: A session planned its own AI agent layer without knowing that Frappe 16.60 ships Flow, and mixed it up with our own flow engine app.

## F28
Never call `frappe.init` or connect by hand. Run probes only under `run-tests`, and count the rows before and after.
- why: Probes outside the test runner left rows on test sites.
