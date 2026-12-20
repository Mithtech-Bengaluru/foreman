# Frappe / ERPNext
- group: frappe
- skill: frappe-dev

## F01
Name every new Mithtech app `framith_<name>` in snake_case. Show users only the product name. Example: `framith_tradedeal` shows "Trade Deal" in app_title, labels, page titles and the README. Rename an existing app only in a rename program (P17).

## F03
Apply E03 with the customer app `framith_<customer>`. It holds only that customer's Custom Fields, Property Setters, print formats, workspaces, fixtures and small overrides. Its required_apps lists the generic apps. Never put a customer check in generic code. Never fork a generic app per customer.

## F19
Keep each app's settings in one Single Settings DocType. Hardcode no setting. Wrap user-facing strings in _(). Give each new DocType a naming series.

## F05
Apply E01 with these owners. The owners are ERPNext for Company, Customer, Supplier, Item, Item Group, UOM, Price List, Employee, Address, Contact, Account, Cost Center, Warehouse and tax templates. HRMS, India Compliance and our framith_ apps own their own masters. Use Link fields, and fetch_from for read-only display.

## F06
Store no computed value unless a measured query is too slow. Then record why in the PR.

## F07
Extend before you create: Custom Fields, Property Setters, doc_events, override_doctype_class, hooks, standard reports, Print Designer, Workflows. Create a DocType only when you cannot extend one.

## F09
List every vendored app in `.claude/vendored.txt` as `apps/<app>/**`; the guard blocks edits there (E09). Every other app is OWN.
- ref: true

## F10
Make site-only changes (Custom Fields, Property Setters, Server and Client Scripts, Customize Form) freely while you work. Before production, package this task's changes in the owning app, and test them on a fresh site. Steps: `<kit>/patterns/package-site-customisations.md`.

## F12
Before you change an app without the `framith_` prefix, report what it holds and the risk. Change it only with an approved plan, a backup and a trial on a site copy.
- ref: true

## F13
Export Custom Fields and Property Setters as fixtures filtered by module. Blanket fixtures overwrite other apps.
- check: check-changed.mjs (report only)

## F14
Put data changes in idempotent patches listed in patches.txt.

## F15
Query with frappe.qb, or with get_all and explicit fields. Never concatenate SQL. Apply B10: never call get_doc inside a loop. Prefer db.get_value, bulk operations and idempotent frappe.enqueue jobs. Cache hot reads with frappe.cache. Add search_index to filtered fields.
- check: check-changed.mjs (Frappe Semgrep rules, report only)

## F16
Apply B02 in every whitelisted method: check permission on the record the caller names, not only the role. Use ignore_permissions only with a comment that says why. Use roles and User Permissions, never hardcoded users. Respect company filters.

## F17
Never write GL or stock ledger entries by hand; use the ERPNext controllers. Respect submit, cancel and amend, accounting dimensions and fiscal years.

## F20
Make apps distributable: required_apps, a version branch, README, CHANGELOG, semver, and clean after_install and before_uninstall hooks.
- ref: true

## F21
Apply E06 with a test class for every DocType you change. Use the test base class the app already uses (`IntegrationTestCase` in Frappe 16).

## F22
Migrate only on dev and test sites (E28).
- check: guard

## F25
Keep a generic app on a feature branch. Merge it only when you have built and tested every requirement ID in its approved spec. This is the exception to E32.
- ref: true

## F26
Reuse one demo or dev site. Create a new site only when the work conflicts with what is on it, or for a program (P04).
- why: Each extra site costs disk, setup time and a place for stale data.
- ref: true

## F27
Before you plan an M or L task on a Frappe app (ERPNext and HRMS included), search the current official docs. Run `node <kit>/scripts/frappe-docs.mjs search <term>`. Read only its pages, with `get <url>`. Never plan a Frappe feature from memory. Skip this for S. Name the pages and the installed Frappe version in the plan. If core or an installed app has the feature, reuse it (E01) and say how ours differs. If docs.frappe.io is unreachable, use the bench source and say so.
- why: A session planned its own AI agent layer without knowing that Frappe 16.60 ships Flow, and mixed it up with our own flow engine app.

## F28
Never call `frappe.init` or connect by hand. Run probes only under `run-tests`, and count the rows before and after.
- why: Probes outside the test runner left rows on test sites.
- check: check-changed.mjs (report only)
