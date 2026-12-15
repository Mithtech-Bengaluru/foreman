# Lessons: Frappe / ERPNext
- stack: frappe

## FG01
Run deletes in bench console and call frappe.db.commit(). bench execute did not commit a frappe.client.delete.
- source: kit pilot
- added: 2026-11-08

## FG02
Drop the database column yourself after you delete a test Custom Field on a dev site. Frappe keeps the column.
- source: kit pilot
- added: 2026-11-08

## FG03
Name the controller class exactly as the DocType, without spaces and with acronyms as written (`SCException`). With a title-cased class, migrate deletes the DocType as an orphan.
- source: inbox
- added: 2026-11-17

## FG04
Guard engine-only fields with a higher permlevel or a validate check. Frappe does not enforce read-only fields on the server, so the REST API can change them.
- source: inbox
- added: 2026-11-17

## FG05
Read child-table values from the browser with frappe.client.get_value and `parent` set. frappe.db.get_value on a child DocType returns only the name.
- source: inbox
- added: 2026-11-17

## FG06
Set a custom new-record dialog in the listview `primary_action`. Frappe 16 resets the Add button after listview onload.
- source: inbox
- added: 2026-11-17

## FG07
Follow `amended_from` in submit hooks, or block amending system-made documents. Cancel-then-Amend gives the document a new name.
- source: inbox
- added: 2026-11-17

## FG08
Take the row lock first in the transaction, or read balances with locking reads. After a plain read, MariaDB keeps the old snapshot.
- source: inbox
- added: 2026-11-17

## FG09
Load the same app checkout for every bench call on a site. Clear the site cache after a call that did not. Redis caches the module map per site.
- source: inbox
- added: 2026-11-17

## FG10
Rename an app in this order: add the new package beside the old one, switch the dependents, rename each site, migrate, remove the old package. Rehearse it on a throwaway site with its own apps file.
- source: inbox
- added: 2026-11-17

## FG11
Read dict hooks per app in install order; Frappe merges them into lists of values. In hook tests, assert on the doctype keys and add a positive control.
- source: inbox
- added: 2026-11-17

## FG12
Fill the item-wise rates JSON for every item when a script sets a Bill of Entry IGST row to Actual. India Compliance rejects an empty JSON.
- source: inbox
- added: 2026-11-17

## FG13
Wrap the ERPNext test bootstrap to relax only the India Compliance checks it fails: zero-rate template, no HSN, non-GST state. Load test data once on the baseline site.
- source: inbox
- added: 2026-11-17

## FG14
Translate labels at request time only. A translation at module import freezes the first request's language in each worker.
- source: inbox
- added: 2026-11-17

## FG15
Put the nvm Node 24 folder first on PATH before get-app or build on a server. A non-interactive ssh shell picks the system Node.
- source: inbox
- added: 2026-11-17

## FG16
Patch shared dicts once in the main thread, around the worker threads. mock.patch.dict inside a thread leaks the patched value.
- source: inbox
- added: 2026-11-17

## FG17
Look for a missing ready line in the error log, force-stop the hung server, let launchd restart it, then re-run tests after Redis returns. MariaDB can hang in replica init before signals work: it holds file locks, never handshakes, and launchd loops failed duplicates.
- source: frappe16
- added: 2026-11-24

## FG18
Re-check content in a doc_events validate hook, as well as in has_permission. A DocShare grants access after the has_permission hooks run, so a hook cannot narrow it.
- source: flowmentor
- added: 2026-11-24

## FG19
Share a guest's own DocType with them, and edit custom DocTypes in the DocType form. Custom DocPerm rows never apply to DocType, and Customize Form refuses custom DocTypes.
- source: flowmentor
- added: 2026-11-24

## FG20
Make per-visitor DocTypes at sign-in. Migrate shared dev sites from one checkout. The Desk router learns DocTypes at page load. A bench migrate from a worktree deletes DocTypes held only by another branch.
- source: flowmentor
- added: 2026-11-24

## FG21
Rehearsals render every public route (home links, catalogue, product, cart) on the migrated copy before the window. A server rehearsal that checked migrate and figures missed a storefront 500 caused by a removed upstream helper (commera beta.6).
- source: frappe16
- added: 2026-11-25

## FG22
Run the whole window as one server-side script, from maintenance on to maintenance off, after all prep and uploads are done. Turning maintenance mode on before a multi-step remote sequence left a production site offline for 8 hours when later steps did not run straight away.
- source: frappe16
- added: 2026-11-25

## FG23
Append with a leading newline and compare the app list with its saved copy before migrating. Appending an app name to the bench app list joined it to the last line, which had no newline, and broke the bench mid-window.
- source: frappe16
- added: 2026-11-25

## FG24
Make one landed cost voucher per receipt by hand with each line's duty, then compare with valuation rates. India Compliance voucher from Bill of Entry is wrong when one invoice has two Bills of Entry and receipts come from the invoice.
- source: FlowMentor
- added: 2026-11-25

## FG25
After each upgrade, switch that access off on every public site and prove from outside that it is gone. A Frappe upgrade can switch AI client access on, so anonymous demo visitors, who are desk users, gain it too.
- source: Mithtech-payload
- added: 2026-11-26

## FG26
Return an explicit yes when no rule applies, and test record-level reads as the restricted user. A permission hook that returns nothing for no rule is read as a denial, so restricted users lose every record read.
- source: flowmentor
- added: 2026-11-28

## FG27
Before a gate, put each bench app copy at the tested version, rebuild, clear the cache and restart the worker. Branch tests miss background jobs: the bench worker runs the bench copy of the app, not the branch under test.
- source: flowmentor
- added: 2026-11-28

## FG28
Refuse a link to a parent the user may not edit, and only recalculate the parent when a child is cancelled. Hooks that copy a child into its parent let a user write into a parent they cannot edit, even on cancel.
- source: framith_tradedeal
- added: 2026-11-28

## FG29
run-tests under env -u for the URL and secret vars passes the affected tests. Container env vars win over site_config, so a rehearsal stack's URL, secret and release vars cause false unit test failures.
- source: flowmentor
- added: 2026-11-28

## FG30
Lift the cap inside the test or scope the query to the test's own records. Leftover rows on a shared test site push new records past capped lists and oldest-first sweeps, failing unrelated tests.
- source: framith_amc_service
- added: 2026-11-28

## FG31
Before a release, check the live ref is an ancestor of the release branch. A guest-facing release must start from the live branch, or it silently removes journeys that are live today.
- source: FlowMentor
- added: 2026-11-29

## FG32
Rehearse every demo release on a copy of live data with the live apps before switching. Apps on the live demo changed new user roles in ways the test bench never showed.
- source: FlowMentor
- added: 2026-11-29

## FG33
After scoping rows, call each whitelisted read as a second user with the first user's ids, and check record permission inside each method. Row permission hooks do not narrow a whitelisted method that checks only a role and reads unfiltered. Tests of lists and forms miss that leak.
- source: flowmentor
- added: 2026-11-30

## FG34
Probe every method that takes a record name, writes included, as a second user with commits and mail blocked, then roll back. Whitelisted writes that check only a role can change any record. Probing reads alone missed calls that end or edit another user's contract.
- source: framith_amc_service
- added: 2026-12-01

## FG35
Repeat the second-user probe in the rehearsal on copies of production data, including standard inserts that link to the first user's records. A permission probe on a bench site passed a call that production-like data allowed. The leak showed only in the release rehearsal.
- source: flowmentor
- added: 2026-12-01

## FG36
Check Link and Dynamic Link targets on save, and test a standard insert as a second user. Scope hooks limit reads only: a user's own record could still link to another user's.
- source: flowmentor
- added: 2026-12-01

## FG37
Compare the live site config with the last rehearsal, and set test limits on the throwaway copy only. A copied site inherits live rate limits, so an end to end test from one address can fail part way.
- source: Mithtech-payload
- added: 2026-12-01

## FG38
Pipe a one-line runner that calls exec on the script file with a fresh globals dict. Piping a multi-line script into the bench console breaks function bodies at blank lines.
- source: Mithtech-payload
- added: 2026-11-17

## FG39
Create interview types with their skills first, then link each interview to a type. In Frappe HR version sixteen, interview rounds are gone. Each interview links to an interview type with expected skills.
- source: Mithtech-payload
- added: 2026-11-17

## FG40
Turn on provident fund and professional tax for the company, and set the employment state on each salary assignment. India Payroll computes provident fund and professional tax itself. Both stay zero until its statutory settings are on.
- source: Mithtech-payload
- added: 2026-11-17

## FG41
Build documents that controllers treat as new with frappe.new_doc(doctype) then update(), not frappe.get_doc(dict). Frappe.get_doc(dict).is_new() is False (no __islocal), so HRMS Appraisal put KRAs in the wrong table and scored 0.
- source: FlowMentor
- added: 2026-11-17

## FG42
Play every new FlowMentor journey in a browser before calling it done, and pass start records as a doctype and name pair rather than a document. Server-side journey smoke passed while the browser failed: client mandatory checks on child rows and website route fields only show in the Desk.
- source: FlowMentor
- added: 2026-11-17

## FG43
Use the bench env python (frappe16/env/bin/python) for compile or lint checks. System python3 cannot compile framith apps: they use Python 3.14 unparenthesized except clauses (PEP 758).
- source: frappe16/apps
- added: 2026-11-18

## FG44
Clear at once and again after commit or rollback, and do not read or store the shared copy in the request that holds the uncommitted write. Clearing a shared Redis cache inside an open transaction lets another worker rebuild it from the old committed rows and keep it with no expiry.
- source: framith_flowengine
- added: 2026-11-29

## FG45
Claim unsorted, loop until a page is empty, flag rows by primary key, use one transaction per page and retry on a deadlock. On MariaDB 11.8 a sorted, limited claim that skips locked rows can return fewer rows than are free, so a short page is not the end of the queue.
- source: framith_flowengine
- added: 2026-11-29

## FG46
End the open transaction before changing the isolation level, and claim rows inside a fresh read. In a background job, changing the isolation level has no effect once the job has read anything, and later locking reads fail.
- source: framith_flowengine
- added: 2026-11-29

## FG47
Test apps from a fresh copy of the committed version, on a site with the same installed apps as production. A local app test passed only because the checkout held an uncommitted file that the committed version needed.
- source: Splendx
- added: 2026-11-30

## FG48
Store a rebuilt cache only when a build on a fresh connection agrees and a token renewed by each clear is unchanged (WATCH). Test with real threads and commits. A shared Redis cache cleared after commit can still be refilled with old rows by a request whose snapshot is older than the commit.
- source: framith_flowengine
- added: 2026-11-30

## FG49
Keep one app-managed role that alone reads level 1, synced on settings and user changes and by a patch. A static level-1 role row cannot hide a field for users holding any of a configurable set of masked roles.
- source: framith_wazapp
- added: 2026-12-02

## FG50
Give class only through the allowed classes option and leave it out of the attributes. The nh3 cleaner panics when class is both an allowed attribute and in allowed classes for one tag.
- source: framith_wazapp
- added: 2026-12-02

## FG51
Remove the share right from scoped roles, or refuse shares to users the hook denies. Test sharing in every permission matrix. A document share grants read and write after an app permission hook says no. Desk assignment creates such a share for an assignee who cannot read.
- source: framith_wazapp
- added: 2026-12-02

## FG52
Prove owner and read-only claims with a test before rating them. Guard fields that pick an acting user in the controller. Frappe 16 refuses an owner change on save, but ordinary read-only fields stay writable through REST.
- source: framith_wazapp
- added: 2026-12-02

## FG53
Keep each print template in the app. Make every Print Format record a stub that includes it, written on migrate. Print formats edited live on a site drift from their repo copy and lose edits.
- source: splendx_mods
- added: 2026-12-02

## FG54
Bump the modified stamp in the JSON, and test the synced record, not only the file. A changed workspace or sidebar JSON does not sync on migrate unless its modified stamp is bumped.
- source: framith_leadtracker
- added: 2026-12-03

## FG55
Judge outside clicks by the composed path, read error text from messages, and check CRM screens live. Widgets in a shadow root inside Frappe CRM break outside-click checks, and frappe-ui errors keep their text in messages.
- source: framith_leadtracker
- added: 2026-12-03

## FG56
Mock the delete calls and the index drop in uninstall tests and assert on the mocks. A test that runs an uninstall hook must mock every destructive call. Index DDL commits and makes deletes stick on a shared test site.
- source: framith_upkeep
- added: 2026-12-03

## FG57
Restart the MariaDB service before any drop or migrate, and do not read those errors as lost data. If MariaDB data sits on an external drive that remounts, the server keeps a dead handle and every site fails as if tables were missing.
- source: framith_upkeep
- added: 2026-12-03

## FG58
Save a copy of the app list first. Afterwards check that each entry imports, and put back the saved list with the new app added. Creating a new app rewrote the bench app list with folder names that do not import, which breaks every bench command.
- source: framith_presence
- added: 2026-12-04

## FG59
Reset cache-backed counters in setUp and restore changed Single values with addCleanup plus clear_cache. Rate-cap counters in Redis and cached Single settings survive Frappe test rollback, so tests leak into each other across runs.
- source: framith_presence
- added: 2026-12-04

## FG60
Mark Installed Application is_setup_complete=1 on the test site before serving it for screenshots. A bare test site made with new-site never finishes the setup wizard, so /desk loops on reload during UI gate screenshots.
- source: framith_presence
- added: 2026-12-04

## FG61
Set the site host name to the origin the browser uses and restart the serve process, which caches site config. Signed file links built from the site host name pointed at the wrong port behind the preview pane, so the browser sent no session cookie and images failed.
- source: framith_presence
- added: 2026-12-04

## FG62
Create custom fields after commit or in a patch/after_migrate, never inside a save. Custom Field creation in a doc's on_update runs DDL, which commits mid-transaction and leaks test rows into the shared site.
- source: framith_leadtracker
- added: 2026-12-05

## FG63
Check pages read-only first, copy the system files, then start once read-only with force recovery, dump everything and reload. A torn redo log after the external drive drops mid-write stops InnoDB recovery even when every data page passes its checksum.
- source: framith_cr8
- added: 2026-12-05

## FG64
Gate on a fresh copy of the prepared test site. Copy scripts must carry the encryption key. Rehearse setups on their own copy. Frappe tests on a site copy that holds setup-rehearsal data or lacks the encryption key give dozens of false failures.
- source: framith_upkeep
- added: 2026-12-05

## FG65
List each app's frontend compile step in its gate. Frappe asset compiling skips Vite frontends that lack a root script. After merging SPA work, compile the frontend and check the page date.
- source: frappe16
- added: 2026-12-06

## FG66
Version Desk assets by content, and let captures wait until the network is idle. A Desk asset version tied only to the app version keeps edited CSS cached, so screenshots show old styles.
- source: frappe16
- added: 2026-12-06

## FG67
Fetch assets.json with cache: no-cache (ETag revalidation) in any custom bundle loader. Frappe nginx serves /assets/assets.json with a one-year Cache-Control, so a client that fetches it gets stale bundle names after a deploy.
- source: framith_cr8
- added: 2026-12-06

## FG68
Restore the symlink before the merge, re-link it after, and copy the private package folder over from the Mac. A tracked dependency-folder symlink to a Mac path blocks git merge on the server, and private registry packages cannot install there.
- source: framith_cr8
- added: 2026-12-06

## FG69
Read dict hooks as one merged dict, unwrap list values, and test hook readers with the real Frappe loader over fake apps. Frappe merges dict-shaped app hooks into one dict and wraps each scalar value in a list. Tests that fake the hook reader hide this.
- source: framith_flowengine
- added: 2026-12-07

## FG70
Moved the fields into the fixture and ran the healthcheck locally before redeploying. Ship new Custom Fields in the app fixture and keep schema writes in installer modules, or a site healthcheck can fail after deploy.
- source: rosemount
- added: 2026-12-07

## FG71
Dry-run the dependency install first and pin every package version that would change before the real install. A plain dependency resolve for a third-party app on a live bench can downgrade shared packages used by every app.
- source: frappe16
- added: 2026-12-09

## FG72
Commit a package manager config file that names the scope registry, without a token, before starting units, and test one install first. The old package manager sends the private registry token only to a known scope registry, so private packages are refused in fresh worktrees.
- source: framith_quotematch
- added: 2026-12-10

## FG73
Find the rows with an indexed read, then delete them by primary key, and prove the plan in a test with two real processes. A delete on a column with no index scans and locks the whole InnoDB table, so concurrent saves hit errors 1020 and 1213.
- source: framith_cr8
- added: 2026-12-10

## FG74
Record measured facts in a report.json next to every shot set. Screenshot runs that record facts per shot (tab rows, selected tab in view, title count) catch layout faults the eye misses.
- source: framith_setter
- added: 2026-12-12

## FG75
Set breadcrumbs when the page shows, and test app layout against the built core TonalDepth styles. Desk replaces page breadcrumbs set during page load, and the core TonalDepth tab rule for small screens wins over a plain app rule.
- source: framith_setter
- added: 2026-12-12

## FG76
Parse the normalised text again and run it only when it equals the checked tree. Frappe safe eval normalises its source again with NFKC, so a checked tree written back as text can turn an escaped fullwidth quote into a real quote.
- source: framith_cr8
- added: 2026-12-12

## FG77
Record template calls with a plain callable class, never a MagicMock. A MagicMock that a Jinja template calls looks unsafe to the sandbox (unsafe_callable is truthy), so the test hid a real commit.
- source: framith_leadtracker
- added: 2026-12-13

## FG78
Keep no stored count. Derive real attempts from the sent messages and the task status in one place, and guard that place with a scan test. A stored attempt counter that several paths add to drifts from what really happened, and the Lost rules that read it moved leads with nothing sent.
- source: framith_leadtracker
- added: 2026-12-13

## FG79
Count every splitlines break when bounding the output of indent or wordwrap. Jinja indent and wordwrap split lines with splitlines, so a size bound that counts only newline misses carriage return and other breaks.
- source: framith_cr8
- added: 2026-12-14

## FG80
Size each value from its contents before it becomes text, and give each guard test a memory ceiling. In Jinja and safe_eval, turning a list, namespace or dict view into text builds it in full before any size check, and an after-check hides this in tests.
- source: framith_cr8
- added: 2026-12-14

## FG81
Install server dependencies app by app and compare the app list afterwards. Full requirements setup on a live bench can rewrite the app list and fail on private packages.
- source: frappe16
- added: 2026-12-10

## FG82
Lift the select limit before any full read, hash or comparison. The bench database shell returns at most 1000 rows, so a ledger hash covers only part of it.
- source: frappe16
- added: 2026-12-10

## FG83
Use solid hex borders in print-format CSS. Load TTF fonts with @font-face and no format() hint. Wkhtmltopdf fades images inside table cells that have rgba() borders, and it cannot load woff2 fonts.
- source: framith_myhr
- added: 2026-12-11

## FG84
Keep GET endpoints read-only. Return a flag, and do the write in a whitelisted POST method. Frappe rolls back database writes made during a GET request, so a frappe.defaults write in a GET endpoint was silently lost.
- source: framith_myhr
- added: 2026-12-11

## FG85
Pin every setting a test depends on in setUp, and reset scratch settings after demos. A Single setting left changed on the scratch site after screenshots failed the full test gate.
- source: framith_myhr
- added: 2026-12-11

## FG86
Wrap it in Promise.resolve(frappe.call(...)) before chaining .finally. Frappe.call returns a jQuery promise: .then works but .finally does not exist.
- source: framith_itemsorter
- added: 2026-12-13

## FG87
Give the scratch bench its own sites/assets: per-app public symlinks plus an assets.json built from the dist files, then restart serve. A scratch bench symlinked to frappe16 serves 404 desk bundles when it reuses the shared sites/assets and its stale assets.json.
- source: framith_itemsorter
- added: 2026-12-13

## FG88
Keep web processes stopped during the whole install and migrate window. Adding an app to a live bench: old web processes return 500 after install, even in maintenance mode.
- source: framith_itemsorter
- added: 2026-12-15
