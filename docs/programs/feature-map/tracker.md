# Tracker: feature-map

| Req ID | Requirement (one line) | Module | Brief | Owner | Test | Status |
|---|---|---|---|---|---|---|
| FM-01 | Each feature has one card, `feature.json`, in its own repo | library | U1-library | session | kit/tests/features.mjs | planned |
| FM-02 | A proof records the proven commit, framework versions, dependency versions, test command, counts, date and computer | library | U1-library | session | kit/tests/features.mjs | planned |
| FM-03 | Trust is draft, tested, approved or retired, per version | library | U1-library | session | kit/tests/features.mjs | planned |
| FM-04 | The library is one small file per feature and stack, on the data branch `features` of the Foreman repo | library | U1-library, U4-upkeep | session | kit/tests/features.mjs, kit/tests/features-share.mjs | planned |
| FM-05 | A script reads the stack of a file or folder and gives one or more lists | library | U1-library | session | kit/tests/features.mjs | planned |
| FM-06 | `features.mjs` core commands, and sharing and upkeep commands | library, upkeep | U1-library, U4-upkeep | session | kit/tests/features.mjs, kit/tests/features-share.mjs | planned |
| FM-07 | Any user or computer can offer a card | upkeep | U4-upkeep | session | kit/tests/features-share.mjs | planned |
| FM-08 | Every computer gets the current list at most one day late, without a kit update | upkeep | U4-upkeep | session | kit/tests/features-share.mjs | planned |
| FM-09 | The stack's own lock file is the version | library | U1-library | session | kit/tests/features.mjs | planned |
| FM-10 | Cards that name a customer stay on this computer and are never sent | upkeep | U4-upkeep | session | kit/tests/features-share.mjs | planned |
| FM-11 | A session starts with the short list for its stack: tested and approved features only | sessions | U2-sessions | session | kit/tests/features-hooks.mjs | planned |
| FM-12 | Planning marks every requirement use, extend or new with a reason, and reads the list a second time by feature | sessions | U2-sessions | session | kit/tests/features-hooks.mjs | planned |
| FM-13 | The brief holds the chosen cards and examples, written by the script | sessions | U2-sessions | session | kit/tests/features-hooks.mjs | planned |
| FM-14 | A hint when a new file looks like a listed feature | sessions | none | owner decides at 60 days | none | deferred |
| FM-15 | After the build, `check` reports likely rebuilds, inside the existing change check | sessions | U2-sessions | session | kit/tests/features-hooks.mjs | planned |
| FM-16 | A repo gets no hint for a feature it is the home of | sessions | U2-sessions | session | kit/tests/features-hooks.mjs | planned |
| FM-17 | Screens: a feature's own screen first, then TonalDepth, then a request to the TonalDepth session | sessions | U2-sessions | session | kit/tests/features-hooks.mjs | planned |
| FM-18 | A feature counts as proven in the test levels only when `verify` passes for that app | sessions | U2-sessions | session | kit/tests/features-hooks.mjs | planned |
| FM-19 | The lookup passes its test before release: 9 of 10 found, at most 1 false in 10, no wrong stack | sessions | U2-sessions | coordinator | trial run, set outside the repo | planned |
| FM-20 | Cards and proof for TonalDepth (web and Frappe), Depot and feature flags (Frappe, web, Rust) | first-features | U3-first-features | session | join tests in each repo | planned |
| FM-21 | Each of these cards has a working example and join tests that the feature exports | first-features | U3-first-features | session | join tests in each repo | planned |
| FM-22 | Pilot: one small Frappe app is built from a brief that holds five hand-written cards | pilot | U0-pilot | session | the pilot app's tests; pilot-report.md | planned |
| FM-23 | A new stack needs one row in the stack table and no code change | library | U1-library | session | kit/tests/features.mjs | planned |
| FM-24 | `verify` allows skipping only when the installed version is the proven one, a proof fits the framework in use, the app does not override the feature, and the trust allows it | library | U1-library | session | kit/tests/features.mjs | planned |
| FM-25 | The owner can withdraw a version | upkeep | U4-upkeep | session | kit/tests/features-share.mjs | planned |
| FM-26 | `problem` records a wrong feature | upkeep | U4-upkeep | session | kit/tests/features-share.mjs | planned |
| FM-27 | `add` installs only from the source the local config names for the card's label | library | U1-library | session | kit/tests/features.mjs | planned |
| FM-28 | A local use log feeds `stats`: find, use, rebuilds, time, safety, upkeep | upkeep | U4-upkeep | session | kit/tests/features-share.mjs | planned |
| FM-29 | On Frappe a feature has one version per bench | library | U1-library | session | kit/tests/features.mjs | planned |
