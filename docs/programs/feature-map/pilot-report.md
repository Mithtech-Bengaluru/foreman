# Pilot report (feature-map, unit U0)

Status: part A done on 2026-12-23. Part B (the build on a site) has not started. No pass or stop result yet.

## Part A produced

All in the pilot's scratch folder, outside every product repo.

- Five draft cards: file storage, flows, push notifications, feature flags, screens. Each has an example file.
- Card notes: the commit to pin, the test command, the test count and the site needs for each feature.
- Baseline: the size of the copies that apps wrote themselves.
- The "Features to use" block for the pilot brief, with P-1 to P-8.

Checked: a throwaway script confirmed that each Python `offers` method exists and that its whitelist state matches its list, and that each hook name is in the code. Examples were not run. No feature test was run. No site and no bench command was used.

## Findings

1. The flows feature has no approval step. The trial card text said "multi-step approvals". P-3 fits a Frappe Workflow, not a feature. So four requirements fit a feature (P-2, P-4, P-5, P-7), not five. There are still four features to count.
2. File storage and feature flags offer server-side Python functions, not whitelisted methods. The card needs separate lists for both kinds.
3. The method in the G2 example, `signed_link`, does not exist. It is `signed_url`. Its link works once, for the signed-in user it was made for.
4. File storage checks no permission when it stores a file. The app must check it. This is the main join to test in the review.
5. Baseline lines of code, middle value per feature: file storage 716, reminder 367, push about 1,020, flags 34; total about 2,140. The copies do more than the pilot asks, so "at most half" is easy to pass.
6. Two apps' own documents disagree with their code (a required app; an old app name). A card must be written from the code.

## Open points

| Point | Who |
|---|---|
| Name a free development site | Coordinator |
| The flows tests need two more apps on the site (the messaging app and ERPNext); most of them fail without the messaging app. Its suite is large and leaves rows if it is stopped | Coordinator: decide the apps before the site is made |
| "Draft, own tests passed on this site" is not true until the coordinator runs them. The brief block says "not run" | Coordinator |
| P-5 needs a reachable ntfy server and a user who opted in. P-7 needs a GrowthBook server. Without one, the right result is a named limit | Coordinator |
| P-3: confirm that "new, a Frappe Workflow" is the right mark, and that "features used right" still counts four features | Coordinator or owner |
| Feature checkouts are shared and can move. Read each commit again before the install | Build session |
| No feature has join tests. Plan section 3 has a `joins` field; all five cards leave it empty | Library unit |
| File storage: not confirmed that the pinned commit is on a remote | Coordinator |
| Baseline for tokens and hours was not read from session logs | Coordinator |
| Whether flows installs without ERPNext, and whether a template condition can stop the reminder, are not tried | Build session |

## Steps done by hand that a script could do

1. Find each feature's package folder among many apps and worktrees.
2. Read the commit, tag, branch, clean state and version of each feature.
3. List each app's whitelisted methods, public functions and hooks.
4. Read the settings DocTypes for defaults that switch a feature off.
5. Read `required_apps` and the Python dependencies, and check that the packages are installed.
6. Count the test functions and find the test command.
7. Check each `offers` entry against the code (a throwaway script did this; keep such a check).
8. Build the brief block from the card files (also a throwaway script).
9. Find copies in other apps by search terms and count their lines and test lines.
10. Keep the pin in the brief block equal to the pin in the notes.
