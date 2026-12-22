# Requirements: feature-map

Scope: phases 0, 1 and 2 of [plan.md](plan.md). The later pilots (phase 3) and new shared apps (phase 4) get their own approval.

Changed by the review of 2026-12-23: FM-02, FM-04 to FM-10, FM-14, FM-18, FM-19 reworded; FM-22 to FM-29 added. No ID was reused.

| ID | Requirement | Module | G0 |
|---|---|---|---|
| FM-01 | Each feature has one card, `feature.json`, in its own repo. A script checks it. A card holds no command and no address | library | new |
| FM-02 | A proof records the proven commit, framework versions, dependency versions, test command, counts, date and computer. Git decides if the code changed. A release proof lives in the feature's repo; a local proof lives on the computer | library | new; git diff, no new hash code |
| FM-03 | Trust is draft, tested, approved or retired, per version. The script sets draft and tested. Only the owner sets approved and retired | library | new |
| FM-04 | The library is one small file per feature and stack, on the data branch `features` of the Foreman repo. No list is edited by hand | library | extend the catalogue format |
| FM-05 | A script reads the stack of a file or folder and gives one or more lists. An unknown stack stays unknown | library | new; the trial script is the model |
| FM-06 | `features.mjs` has `find`, `show`, `list`, `match`, `add`, `prove`, `verify`, `check` in the core, and `publish`, `send`, `accept`, `sync`, `upgrade`, `audit`, `problem`, `stats` for sharing and upkeep | library, upkeep | new |
| FM-07 | Any user or computer can offer a card. It reaches the library only after the owner accepts it. The accept step reads single files, never merges a branch and makes no kit release | upkeep | new; reuse the text checks of `kit/lib/inbox.mjs` |
| FM-08 | Every computer gets the current list at most one day late, without a kit update. It works offline with the last copy. Each card is checked again when it is read | upkeep | extend the daily skill sync job |
| FM-09 | The stack's own lock file is the version. `features.lock.json` names the library features of an app, and holds the commit only for Frappe. A newer feature changes no app by itself | library | new |
| FM-10 | Cards that name a customer stay on this computer and are never sent | upkeep | reuse `catalog/private/` and `privateNames` |
| FM-11 | A session starts with the short list for its stack: tested and approved features only | sessions | extend session start, Node and Rust |
| FM-12 | Planning marks every requirement use, extend or new with a reason, and reads the list a second time by feature | sessions | extend G0, mini pack, architect |
| FM-13 | The brief holds the chosen cards and examples, written by the script | sessions | extend the brief template |
| FM-14 | Deferred. A new file that looks like a listed feature gives one hint per feature per session. Built only if the 60-day measures ask for it | sessions | deferred; not in this build |
| FM-15 | After the build, `check` reports likely rebuilds, inside the existing change check | sessions | extend `check-changed.mjs` and the checker |
| FM-16 | A repo gets no hint for a feature it is the home of | sessions | new |
| FM-17 | Screens: a feature's own screen first, then TonalDepth, then a request to the TonalDepth session | sessions | extend the `ui` skill |
| FM-18 | A feature counts as proven in the test levels only when `verify` passes for that app | sessions | extend `test-levels.md` |
| FM-19 | The lookup passes its test before release: 9 of 10 found, at most 1 false in 10, no wrong stack. A stack under 8 of 10 keeps its session-start list off. The saved past work stays outside the repo | sessions | new |
| FM-20 | Cards and proof for TonalDepth (web and Frappe), Depot and feature flags (Frappe, web, Rust) | first-features | new files in 6 repos |
| FM-21 | Each of these cards has a working example and join tests that the feature exports | first-features | new |
| FM-22 | Pilot: one small Frappe app is built from a brief that holds five hand-written cards. No kit code changes. A report gives the measures of plan section 10 and a pass or stop | pilot | new; throwaway app |
| FM-23 | A new stack needs one row in the stack table and no code change. Cards may name any stack in the table | library | new; replaces the fixed lists |
| FM-24 | `verify` allows skipping only when the installed version is the proven one, a proof fits the framework in use, the app does not override the feature, and the trust allows it | library | new |
| FM-25 | The owner can withdraw a version. `add` refuses it, session start warns, `audit` lists the apps that use it, `upgrade` moves one app or one bench | upkeep | new; reuse `projectDirs` in `kit/lib/folders.mjs` |
| FM-26 | `problem` records a wrong feature. The fix happens in the feature's repo only. An override in an app turns skipping off | upkeep | new; reuse `gate.mjs --escaped` |
| FM-27 | `add` installs only from the source the local config names for the card's label. It refuses another registry and writes no credential | library | new |
| FM-28 | A local use log feeds `stats`: find, use, rebuilds, time, safety, upkeep. The stop rules of plan section 10 read it | upkeep | new; no network |
| FM-29 | On Frappe a feature has one version per bench. `add` and `verify` report a difference between the lock file and the bench | library | new |
