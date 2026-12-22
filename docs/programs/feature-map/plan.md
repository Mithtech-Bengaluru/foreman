# Feature library: plan

Status: scope confirmed by the owner on 2026-12-23, after the [audit of all applications](audit.md). A second session reviewed the plan against the kit code on 2026-12-23 (section 14). The build plan is in `modules/` and `briefs/`, and waits for approval. Nothing is built. It replaces the "small shared blocks" recommendation in `research.md`.

## 1. Decision in short

- The unit is a whole feature: its screens, data, permissions, settings and tests in one installable package.
- A feature is a Frappe app, a Medusa plugin, a Rust crate or an npm package. We already have all four kinds.
- The library is open to every stack: Flutter, React Native, Go, plain Python, Tally and later ones. A new stack is one entry in a stack table and its cards. It needs no code change (section 6).
- A hand-made pilot runs before any kit code. Its result decides if the build starts (sections 9 and 10).
- One feature may have a package per stack under one name, as feature flags already do. The packages share a contract and its tests, not code.
- Most of the library is packages we have. Two features are missing everywhere and need new Frappe apps: file import and sign-in codes. Each gets its own approval.
- Each feature carries one card, `feature.json`, in its own repo. Foreman builds the library list from the cards. Nobody edits the list by hand. It reaches other people and computers through git, on a data branch apart from the kit's code (ADR-002).
- Foreman puts the list for the stack into every plan and brief. Sessions do not have to search for it.
- A script writes the proof. A person approves the trust level.

## 2. What exists today

| Part | Medusa | Frappe |
|---|---|---|
| Installable features | 27 plugins in one repo | Many apps: for example Marshall, Assent, ntfynext, Depot, KYC, Presence |
| Versions | npm versions, private registry | `__version__` in each app; most apps have no release tags |
| Self-description | `factory.extension.yaml`: provides, requires, conflicts, Medusa range, settings, HTTP checks | None. `required_apps` has names only, no versions |
| Assembler | `medusa-factory`: a manifest picks features, then it builds and checks a store and writes a lock file | None |
| Trust | A status column in the plugin README, written by hand | None |
| Proof tied to a version | None | None |
| In Foreman's catalogue | 10 entries, no trust or proof | 23 entries, no trust or proof |

Six findings shape the plan:

1. **Medusa is most of the way there.** Reuse the factory. Add trust, limits and proof.
2. **Hand-kept lists go stale.** The factory's capability matrix marks seven capabilities "unimplemented" that plugins now declare: company accounts, quotes, RFQ, gift cards, referrals, loyalty and GST.
3. **Limits are not written down where a tool can read them.** Assent declares only `frappe` as required, but it is built on ERPNext's Contract and Contract Template.
4. **"Installable" does not mean "tested".** 6 of 27 Medusa plugins have tests against a real Medusa app or module. Wallet's money tests do not run with the normal test command.
5. **File counts mislead.** Depot has one test file, but it holds 22 tests of permission, expiry, storage and limits. The proof must record what ran, not how many files exist.
6. **The most repeated features have no shared version.** File import has at least eight copies on Frappe alone.

## 3. The feature card

One file, the same fields in every stack. The file is JSON (ADR-001); the example uses YAML because it is easier to read. It is not the final content for Assent.

```yaml
schema: 1
id: document-signing               # the same id in every stack
title: Agree to or sign a document
stack: frappe
package: framith_assent
trust: draft                      # draft | tested | approved | retired
use_when: A person must accept or sign a versioned document.
not_for: Contracts negotiated line by line.
works_only_if:                    # each line has a check, or says "manual"
  - { need: ERPNext is installed, check: "app:erpnext" }
  - { need: Outgoing email is set up, check: manual }
setup: [Create an Assent Flow, Choose who signs]
offers:                           # the only supported ways to connect
  api: [framith_assent.api.request, framith_assent.api.status]
  events: [assent_on_signed]
also_called: [e-sign, consent form, accept terms]   # words people use
signals: [sign_document, signature_pad]             # names seen in code
example: docs/example.py         # a few lines that work, run by the proof
data: [personal, location]        # raises the checks in section 5
joins: framith_assent.tests.joins # tests that an app using this feature runs
```

- **No copied facts.** The version comes from the package. For Medusa, `provides`, `requires`, `conflictsWith`, settings and HTTP checks stay in `factory.extension.yaml`, and the list builder reads both files. The factory rejects unknown fields in its own file, so a separate card needs no factory change.
- **Public surface.** Apps use only what `offers` lists. Everything else in the feature may change.
- **Customer-specific apps get no card.** They use the library; they are not in it.
- **A card holds no command and no address.** It names the package and a source label, for example `private-npm`. Each computer's local config maps the label to an address. The list never carries text that a script runs.
- **Stack is free text from the stack table.** The card checker accepts every stack the table names.

## 4. Trust levels

| Level | Means | Who sets it | Sessions may |
|---|---|---|---|
| draft | Card exists; proof missing or out of date | Anyone | Use it only if the plan says so, with the feature's own tests |
| tested | A current proof exists for this version | The script | Use it, and say so in the plan |
| approved | Tested, used in one real app, limits reviewed | The owner | Use it by default |
| retired | Replaced; the card names the replacement | The owner | Not use it in new work |

A feature that depends on another cannot be ranked above it. A script lowers a feature to draft when its proof no longer matches.

Rules added by the review (owner decision D4 in `modules/0-review/G1.md`):

- **Trust belongs to a version.** The list says which version was proven. `add` installs that version, not the newest.
- **Approval belongs to the feature.** A new version keeps "approved" when it has a current proof. It falls back to "tested" when the major version, `offers`, `works_only_if` or `data` changed. Then the owner approves again.
- **"Tested" is a claim by one computer.** The owner's accept step checks it again (section 5). "Approved" needs a test run on the owner's computer.
- **Session start shows tested and approved features only.** Drafts appear in `find`, `list` and plans, marked as drafts.

## 5. Proof, and when tests may be skipped

The proof is a small file written by the test script. It records the proven commit, the framework versions, the versions of the features and apps it needs, the test command, the counts, the date and the computer.

| Situation | Run |
|---|---|
| An app uses a feature with a current proof | Install, permissions and join tests only |
| The feature's code changed | The feature's full tests, once, in the feature's repo |
| Frappe, ERPNext, Medusa or another framework changed version | Each feature's full tests once per bench or store, not once per app |
| The app overrides or patches the feature | No skipping: the feature's full tests run in that app |
| Money, permissions, identity or face data | Join tests also cover refused access and wrong input. The feature's own tests are skipped only when it is approved |

- The app's own code and its full gate stay as they are.
- A proof covers a feature alone. It does not prove a combination. The join tests cover that.
- Database engine and time zone go into the proof when a feature's card names them as limits.

**Two kinds of proof (ADR-004).**

| Proof | Where | Made by | Use |
|---|---|---|---|
| Release proof | `feature.proof.json` in the feature's repo | The feature's owner session, at a release | It goes into the list |
| Local proof | `~/.claude/foreman/proofs/` on one computer | `prove` on that computer | It covers another framework version on that bench or store |

- No computer overwrites the release proof to record its own environment. That stops several people from changing one file.
- "Code changed" is a git question: the diff from the proven commit to now, without the card and the proof. No new hash code is needed.

**`verify` decides, in seconds, if skipping is allowed.** All four must hold:

1. The installed version is the proven one. The stack's own lock file says so: the npm or pnpm lock, `Cargo.lock`, the factory lock. Frappe has none, so `features.lock.json` holds the commit, and the app folder must be clean.
2. A release proof or a local proof matches the framework versions in use.
3. The app does not override the feature. The check reads the stack's own places: `override_*` and `doc_events` on the feature's records in Frappe hooks, `overrides` and patch folders in npm, `[patch]` in Cargo.
4. The feature's trust is tested or approved, and approved for money, permissions and personal data.

If one fails, `verify` names it and the feature's own tests run. The app's gate runs `verify`. A site-level change (a Custom Field or a Server Script on a live site) is not visible to it; the join tests cover that.

## 6. How a session finds and uses a feature

Sessions rarely search by choice: 1 of 383 opened the catalogue. So the lookup runs by itself, and reuse takes less work than writing new code.

**One script, `features.mjs`.** It reads the generated list from disk. It makes no AI call and no network call.

| Command | Result |
|---|---|
| `find "<words>"` | The best three matches, one line each, or "no match" |
| `show <id>` | The card: when to use it, limits, setup, how to call it, a short working example |
| `add <id>` | Checks the limits, adds the dependency at a fixed version, updates the lock file, adds the join tests, prints the example |
| `list --stack <name>` | The whole list, one line per feature |
| `check` | New code in this change that looks like an existing feature |
| `verify` | If the app may skip a feature's own tests (section 5) |

The commands for proof, sharing and upkeep are in `modules/library/G1.md`. The pilot's list of manual steps decides which of them the build keeps.

**What a trial on real data showed (2026-12-23).** A rough version ran with 26 features.

| Method | Tried on | Result |
|---|---|---|
| Word matching | 1,763 chat requests | Hints on 275. In 45 hints read by hand, about 7 were useful |
| Word matching | 60 written requirements | Found 14 of 22 needed features; 1 false hint in 31 |
| A small AI model reads the whole list | The same 60 requirements | Found 20 of 22; 1 false hint in 31 |
| Both together | The same 60 requirements | Found 21 of 22; 2 false hints in 31 |
| Names in code | 3,897 Python files | Fired on 130 files; shows the repeated imports, sign-in codes and approvals of the audit |

Seven unclear requirements were left out. The author of this plan set the right answers, the sample held extra likely matches, and each method ran once. Treat the figures as a direction, not a benchmark.

**So the lookup works on requirements and code, not on chat:**

1. **Session start.** The short list for the project's stack goes in: id and "use when", about 400 to 600 tokens per stack. This covers small tasks that have no plan.
2. **Planning.** The session compares every requirement with the list and marks it: use, extend, or new with a reason. The script adds its word matches as a second opinion and reports any requirement without a mark.
3. **Briefs.** The script writes the chosen cards and their examples into each brief. Worker sessions see only the brief, so this step matters most.
4. **After the build.** `check` compares the names in new files with each card's `signals` and reports likely rebuilds. It runs once per change, inside the existing change check.
5. **Later, only if needed: a hint when a new file is created.** No trial measured its value, and it starts a process on every file write. It waits until the measures show rebuilds that steps 1 to 4 miss (owner decision D6).

There is no hook on chat messages. Every step only informs. None blocks, in line with the owner decision of 2026-12-15.

**Stacks stay apart.**

- Every card names its stack and the framework versions it fits.
- **The stack list is open.** One table, kept as data beside the list, names each stack: its id, the manifest files that mark it, and the lists a file of that stack reads. A new stack (Go, Tally, a new mobile kit) is one new row and its cards.
- The kit has four stack readers today (session start in Node and Rust, the gate reader, the test command reader). The new reader serves the feature lists only. A test checks that it agrees with session start on the same sample folders. Merging the readers is not in this program.
- The script reads the stack from the file in use and its nearest manifests. One file may get two lists, because apps mix languages:

| Work on | Lists |
|---|---|
| Python in a Frappe app | Frappe |
| Vue, React or JavaScript in a Frappe app, also in a front-end folder beside it | Frappe and web |
| Rust in a desktop app | Rust |
| Screens of a desktop app | Web and Rust |
| Medusa back end; its admin screens | Medusa; Medusa and web |
| Next.js, Payload or NestJS | Node and web |
| React Native; Flutter | Their own lists |
| Python outside a Frappe app | Plain Python |
| Go, Tally and any later stack | Its own list, from its row in the stack table |

- `find` and the session-start list show only those lists. `add` refuses a package of another stack or an unsupported version.
- If only another stack has the feature, the script says so. The session may call it over its API if it runs as a service, or reuse its contract and test cases. It never copies or translates the code without approval.

**Screens: this order.**

1. A library feature that has its own screen: use the whole feature, screen included. Do not redraw the screen.
2. No feature has the screen: build it with TonalDepth.
3. TonalDepth lacks a part: ask the TonalDepth session to add it.

The library holds no components. It has one entry for them, which points to TonalDepth. A feature's own screens must use TonalDepth before the feature can be "approved". Medusa storefront kits use another design set today; they need an owner decision.

**Second trial, with stacks (2026-12-23).** Detection ran on 34,525 files of 40 repos in about one second. The matching test used 221 real feature commits. Two stronger AI reviewers set the expected answers separately, and an item counts only where they agree. A small model then picked from the lists.

| | Separate list per stack | One mixed list |
|---|---|---|
| Needed features found | 36 of 43 | 25 of 43 |
| False hints | 5 of 166 | 4 of 166 |
| Picks from a wrong stack | 0 of 112 | 7 of 96 |
| TonalDepth named for screen work | 55 of 64 | 56 of 64 |

Features found per stack: Rust 12 of 14, Frappe 12 of 14, JavaScript 5 of 5, Medusa 7 of 10.

What follows from it:

- Separate lists are better, so they stay. The result is below the target of 9 in 10.
- All five false hints were Rust, four of them in the hub's own repo. A repo no longer gets hints for the feature it is the home of.
- Medusa back ends also get the server features of the Node list, such as feature flags. The trial list missed this.
- The hub and outbox cards were confused with each other. Their "use when" lines need a clear difference.
- First detection errors, now corrected in the trial script: a Frappe app read as plain Python, a front end stored beside its app, and phone apps read as websites.
- A file with no manifest above it that names a stack returns "unknown" and lists the repo's stacks. The trial script guessed "web".

Limits: AI reviewers set the answers, not people. JavaScript and Medusa had few cases. Nineteen Medusa commits were left out because their folders have moved since. Commit texts describe finished work, so they may be clearer than a new request. The trial shows that a session finds the feature, not that it uses it well.

**Third trial, better cards (2026-12-23).** 240 other feature commits, none used before. The cards were changed first, from the misses of the second trial, and then tested. Same method: two stronger AI reviewers, and an item counts only where they agree.

| | Current cards (2 runs) | Clearer cards | Clearer cards and a second look |
|---|---|---|---|
| Needed features found | 22 and 26 of 36 | 30 of 36 | 32 of 36 |
| False hints | 0 of 185 | 2 of 185 | 6 of 185 |
| TonalDepth named for screen work | 64 and 66 of 77 | 71 of 77 | 73 of 77 |
| False TonalDepth hints | 1 and 0 of 157 | 6 of 157 | 2 of 157 |

What the plan takes from it:

- Every card says what it also covers. Where two cards are close, it says what it is not for. The list grows by 100 to 200 tokens, to 460 to 580 in the two largest cases.
- Planning reads the list twice: once per requirement, then once per feature ("which requirements need this?"). Only planning does the second look. Session start and the code check stay as they are.
- The script rejects an id that is not on the list for that work. One run made one such pick, a feature in its own home repo. No run picked from a wrong stack.
- A card change ships only if a rerun on saved past work finds as much as before and adds no more than 1 false hint in 30 items.
- Hints never block or install anything. The session still reads the card and its "works only if" list before it decides.

Limits: the clearer cards had one run with and one without the second look, and results vary by chance (22 and 26 for the same cards). One of the two reviewers read the clearer cards, which may favour them; against the reviewer who read the current cards the order is the same (22 and 27, then 30, then 33 of 39). Rust stays the weakest at 5 of 8; two of its three misses are the outbox in the hub's own repo.

**The library learns from use.**

- A missed match adds its words to the card.
- Each "new, because ..." is counted. The same need in two apps becomes a proposal for the next shared feature.
- A feature that sessions see but do not use gets a review: wrong limits, unclear card, or hard to install.

**The lookup must pass a test before it ships.** Use fresh requirements, with the right answers set by a second person or the owner. The planning step must find at least 9 of 10 needed features, with a false hint on at most 1 in 10 others. The code check must stay silent on at least 95% of files. No pick may come from a wrong stack.

- Each stack counts alone when it has 10 or more cases. A stack under 8 of 10 keeps its session-start list off until its cards improve. Rust is at 5 of 8 today.
- The saved past work stays outside the repo, in a folder named in the local config. Foreman's `main` is public, and neutral wording does not make customer work safe to publish. The repo holds a small invented sample for the tests.

The brief names the chosen features, and the worker reads those cards first.

## 7. Assembling an app

**Medusa:** keep `factory.yaml` and `mfx generate`. The factory already resolves dependencies, builds, checks and locks versions.

**Frappe:** add a small recipe file and one script in Foreman. The script reuses the factory's idea, not its code.

```yaml
app: framith_example
features: [flows, push-notifications, file-storage, feature-flags]
```

The script checks that each feature exists, is trusted and fits the bench. It then writes `required_apps`, a lock file with exact versions, the setup list, and a join test file. The session builds only the app's own records, screens and rules.

- **One version per bench.** A bench holds one copy of each Frappe app, so two apps on one bench cannot use two versions of a feature. `add` and `verify` compare the lock file with the copy on the bench and report a difference. An upgrade applies to every app on that bench, and the join tests of each of them run.
- **One owner per version fact.** Where the stack has a lock file, that file is the version. `features.lock.json` names which dependencies are library features. Only Frappe stores a commit there.
- **Join tests are called, not copied.** The feature exports them. The app gets a short generated file that calls them with the app's own data.
- In a store that has `factory.yaml`, `add` changes nothing and prints the factory step. The factory stays the one assembler.

**Marshall is the connecting layer on Frappe.** Features offer events and actions to it. Reminders, waits and approvals become set-up flows instead of new code. Fixed rules such as pricing, stock and payroll stay in the app.

**Rust, Next.js and Payload:** the same card and list. A new app adds the package at a fixed version or git tag. No assembler until several features are ready there.

**Small engine parts** such as a job runner or once-only actions get no card. They ship inside the first feature that needs them. For example, file import contains the job runner.

## 8. Which features, in which order

The order follows three questions: is it ready, how many apps need it, and how risky is it?

**Wave 1: card and prove what is ready.** No feature code changes.

| Feature | Package | Stack |
|---|---|---|
| Screens, charts, chat, app shell | TonalDepth packages and `framith_tonaldepth` | Frappe, web |
| File storage | `framith_depot` | Frappe |
| Feature flags | `framith_growthbook`, `@mithtech-bengaluru/growthbook`, `mith-flags` | Frappe, web, Rust |

**Wave 2: small fixes, then two pilots.**

| Feature | Package | Work first |
|---|---|---|
| Flows, reminders, approvals | `framith_marshall` | Confirm the full run on `main`; correct the README and status file |
| Push notifications | `mith_ntfy` (repo `ntfynext`) | Keep one checkout; correct the README; tag |
| Offline payment and booking | `@mithtech-medusa/offline-sales` | Card and proof |
| Gift cards, referrals, popups | `@mithtech-medusa/marketing` | Card and proof |

**Wave 3: build the shared versions we keep rewriting.** Each one is its own approval.

| Feature | Start from | Placement |
|---|---|---|
| File import | Three existing versions (see the audit) | New generic Frappe app |
| Sign-in codes | Schools | New generic Frappe app; Convers8 and SMS stay the senders |
| Approval inbox | My HR's board | Marshall, if its owner session agrees |
| Guest links | Upkeep | Decide with sign-in codes |

**Wave 4: by need, when a real app asks.**

- Frappe: Convers8, KYC, document signing, Wallet, Enrichment, Social, AdSignal.
- Medusa: the other plugins, after the consolidation program settles overlaps. Add tests against a real Medusa app before "tested".
- Medusa gaps: courier shipping, returns and refunds, sellers and payouts.
- Rust and desktop: updater, printing, encrypted database, offline map packs.
- Website: messaging with OTP, consent and analytics.
- Other stacks (Flutter, React Native, Go, plain Python, Tally and later ones): a card when a real app asks. The feature-flag client for Dart is the first candidate.

**No card:** the four other WhatsApp stacks, retired sync apps, direct product connectors (frozen by the hub decision), dashboards with domain figures, AGPL code. **Separate project:** face check-in.

Existing apps do not move to library features in this program. They move only when someone next changes that part, with their own approval.

## 9. Phases

| Phase | Result | Continue when |
|---|---|---|
| 0. Pilot by hand | Five hand-written cards; one small Frappe app built from a brief that holds them; a measure report. No kit code | The pilot passes (section 10) and the owner approves the build packs again |
| 1. Card and list | Card format, checker, list builder, stack table, proof and `verify`, `add`; Wave 1 cards | The list builds with no hand edits, and a code change makes a proof go stale |
| 2. Sessions use it | The session-start list, the list in G0, mini pack and brief, the after-build report; sharing and upkeep commands | The lookup test in section 6 passes, and a test session uses the right feature without being told |
| 3. More pilots | Wave 2 cards; Frappe recipe script; one test store | The 30-day and 60-day measures in section 10 are met |
| 4. Shared versions | Wave 3, one feature at a time, file import first | Each is used by one real app |
| 5. By need | Wave 4, in any stack | Owner decides per feature |

- Phase 0 changes no kit file and no feature repo. The cards sit in the pilot's scratch folder. It builds one throwaway app on a free development site.
- Phases 1 and 2 change Foreman, and phase 1 also adds files to the Wave 1 packages.
- The pilot's result is written into `modules/library/G3.md`. That reopens the pack on the review page. The owner's second approval there is the go for phases 1 and 2.
- Phase 4 is the largest cost, so it comes after the 60-day measurement.

## 10. Measures and stop rules

The trials show that a session finds the feature. No trial shows that it uses the feature well, or that this saves time. The pilot tests that first, at the lowest cost.

**Pilot (phase 0).** One small Frappe app with about eight requirements. Five of them fit one of four features: file storage, flows (a reminder and an approval), push notification and feature flags. The screens are the framework's own form and list, so the pilot needs no wireframe. A feature whose limit is not met on the site counts as used right when the session names the limit and builds no copy.

| Measure | How | Pass |
|---|---|---|
| Features used right | The checker reads the code: installed at a fixed version, called only through `offers`, nothing copied | 3 of 4 or more |
| Requirements met, gate passed | The app's own gate | All |
| Defects | Review by a checker that did not build it | No defect in a join that the tests missed |
| Tokens and hours | The session's own counts, against the baseline | At most two thirds of the baseline |
| Code the app owns | Line count, against the baseline | At most half |
| Manual steps | Each step the session did by hand, listed | A list; it trims the build |

- Baseline, without a second build: the size of the copies that existing apps wrote for the same four features, and the tokens of past sessions that built them, where the logs hold them.
- Control, plan only: a fresh session with today's kit writes the plan for the same requirements. Count the features it plans to rebuild.
- One build is a signal, not a benchmark. A second full build without the library would double the cost and still be one sample (owner decision D1).

**After the build.** A local use log, one line per event, feeds `features.mjs stats`. It makes no network call.

| Measure | Source | Target |
|---|---|---|
| Find | The lookup test (section 6) | 9 of 10; at most 1 false hint in 10 |
| Use | Plan marks; a checker reads 20 plans a month | 7 of 10 fitting requirements marked use or extend, at 30 days |
| Rebuilds | `check` reports that a person confirms | At most 1 a month after 60 days |
| Time | Tokens and test minutes per requirement, use against new | A third less for use |
| Safety | Escaped bugs that a skipped feature test would have caught (`gate.mjs --escaped`) | None |
| Upkeep | Owner minutes a week on accepts; cards with no use in 90 days | Under 15 minutes; unused cards get a review |

**Stop rules.**

| When | Then |
|---|---|
| The pilot uses fewer than 2 features right, or costs more than the baseline | Stop. Keep the cards and the audit. Build nothing |
| The lookup test fails after two rounds of card changes | The scripts ship. The session and planning text stays off |
| One escaped bug from a skipped test | Skipping is off for that feature until its fix and a new proof |
| Two such bugs in 60 days | Skipping is off for all features. Rethink section 5 |
| At 60 days: fewer than 5 uses in real work, or use under 4 of 10 | No phase 4. The list stays as a read-only aid |
| A stack has no use in 60 days | Its session-start list goes off |

The one-third line is a proposal, not a benchmark.

## 11. Risks

| Risk | Answer |
|---|---|
| A faulty feature breaks many apps | Exact versions in the lock file; apps upgrade one at a time; a bad version is withdrawn (section 15) |
| A stale proof is trusted | Git decides, not a person; `verify` runs in the app's gate |
| A proof is written by hand | The accept step checks it again; "approved" needs a run on the owner's computer |
| Card text reaches every session and could carry instructions | Every computer checks each card when it reads the list: plain text, fixed lengths, no commands, no links. A card that fails is left out and named |
| A public package with the same name as a private one gets installed | `add` installs only from the source the local config names for that label, and refuses when the package would come from another registry |
| The time saving is not real | Pilot first; stop rules in section 10 |
| A skipped test hides a bug | `verify` has four conditions; an escaped bug turns skipping off |
| Heavy dependencies (Presence needs HRMS, Wallet needs Lending) | `works_only_if` shows them before the choice is made |
| Two features overlap (`b2b-sales` and `b2b-wholesale`, `pages` and `storefront-cms`) | One owner per job; the second gets no "approved" level |
| Cards become another chore | Few hand-written fields; the checker reports a missing card at release |
| Closed-source apps and GPL code | The card names the licence limit; the bridge rule stays |

## 12. What this touches

- **Medusa consolidation program** (`medusa-plugins/docs/programs/medusa-consolidation`): requirements are confirmed, its decisions are still "proposed". It settles one source repo and the overlaps. Card the two Wave 2 plugins now and the rest after it.
- **Ruling of 2026-11-26, "copy, never import"**, in Marshall. Features are installed apps called through an API or hook, which is close to that ruling's exception for running services. The owner confirmed on 2026-12-23 that library features count as that exception (ADR-003).
- **Rule for Medusa plugins:** no plugin requires another. Joins go through events and links, so this stays.
- **Foreman catalogue:** the list extends it. There is no second catalogue. The validator accepts only fixed fields today and needs the new ones.
- **Lesson inbox (`contribute.mjs`, `maintain.mjs`):** not extended. Cards use their own accept step (section 16).
- **Plan format (kit 3.3.0, on a branch on 2026-12-23, not on `main`):** one plan file per program with a Features column, and a features block in the brief. Unit U2 fills and checks these and adds none of its own. U2 starts after that branch is merged or dropped.
- **Test levels (`test-levels.md`):** "proven" gains library features that pass `verify`. The "critical" row stays: the app module's full suite runs even when the part is reused.

## 13. Not checked

- The review of 2026-12-23 read the kit code. It ran no trial again and no test.
- If the public copy takes only `main`. Today it holds `main` only, and the main remote holds `main` and `inbox`. The owner confirms the sync job's setting (decision D2).
- No tests, sites or stores were run for this plan.
- The current content of the private registry was not checked; the plugin README was used.
- Whether any feature's tests pass today. The proof step answers that.
- The limits listed in section 6 of the audit.

## 14. Review of 2026-12-23: what changed and why

A second session checked the plan against kit 3.1.2 and challenged it. The decisions with the owner (unit, install never copy, list only, trust levels, skipping, stacks apart, screens, Marshall, hints inform, no rewrite) stay as they are.

| Found in the code or the plan | Change |
|---|---|
| No trial shows use or time saving, and the build came before the pilot | A hand-made pilot is phase 0. The build waits for its result |
| The plan named four stacks | The stack list is open and is data (section 6) |
| `maintain.mjs` merges the whole `inbox` branch into `main`, then makes a kit release with a tag and a push | Cards do not use it. A card accept reads single files and makes no kit release (section 16) |
| A card accept on `main` would also publish unreleased kit work, and `main` is public | The list lives on a data branch, `features` (ADR-002) |
| The plan said git reports two changes to one card. The inbox code rejects the second as a duplicate | An offer names the list entry it started from. A late offer is refused with both versions shown |
| The proof was one file that every computer would rewrite for its own framework version | Release proof in the repo, local proof on the computer (section 5) |
| Nothing checked that the installed copy is the proven one, or that the app does not override it | `verify`, with four conditions (section 5) |
| A bench holds one copy of a Frappe app | One version per bench; an upgrade tests every app that uses it (section 7) |
| No way to find the apps that use a bad version | Withdrawn versions, `audit` and `upgrade` (section 15) |
| No path for a wrong feature | `problem`, fix in the feature's repo only, trust lowered by the owner (section 15) |
| Private package names in a public list invite a look-alike package | Source labels; `add` refuses another registry (section 11) |
| A proof file can be written by hand | Accept checks it; approval needs the owner's own run (section 4) |
| The write hook starts a process on every file write and has no trial | Deferred (section 6) |
| A fifth stack reader, and a fixed stack list in the inbox checker | One stack table as data; a test compares it with session start |
| The saved trial set would sit in a public repo | It stays outside the repo |
| The self-updater was removed in 3.0.11; only the daily skill sync remains | The list fetch joins that job. It reads data only (decision D3) |

Also found, outside this program: the `inbox` merge in `maintain.mjs` runs before the owner's yes and brings every file of that branch into `main`. It needs its own small fix.

## 15. Upgrades, security fixes and a wrong feature

**A new version.** The list shows it. No app changes by itself. `upgrade <id>` changes one app, or one bench on Frappe, runs `verify` and the join tests, and updates the lock file.

**A bad version.** The owner marks it withdrawn in the list: the version, one line of reason, and the version that fixes it.

- Every computer has the mark within a day.
- Session start prints one safety line when the project uses a withdrawn version. It informs; it does not block.
- `audit` reads the lock files of every project on this computer and lists the apps on a withdrawn or older version. Each person runs it on their own computer; the owner asks for the lists.
- `add` refuses a withdrawn version.

**A wrong feature.** A session that finds a bug in a feature runs `problem <id> "<one line>"`.

1. The app never patches the feature. The fix goes to the feature's repo, by its owner session, with a regression test and a new proof.
2. Until then the app keeps the last good version, or the plan approves a named override. An override turns skipping off for that feature in that app.
3. The report goes to the owner with the next offer. The owner lowers the trust or withdraws the version.
4. If the bug passed a gate, it is recorded as an escaped bug with the feature's id. The stop rules in section 10 count it.

**A retired feature.** Its card names the replacement. Apps move when that part next changes, as section 8 says.

## 16. Sharing between people and computers

| Step | Who | What happens |
|---|---|---|
| Offer | Anyone, with a typed yes | `publish` checks the card and writes a pointer: feature, repo, commit, and the list entry it started from. `send` pushes it to the branch `features-inbox` |
| Accept | The owner only | `accept` reads each pointer as one file. It never merges a branch. It reads the card and the proof from the named commit when that repo is on this computer, checks the proof against the code, shows the difference to the list, and asks |
| Publish | The owner's yes in `accept` | One commit on the branch `features`, and a push of that branch only. No kit release, no tag, no change to `main` |
| Fetch | Every computer, at most once a day | The daily job fetches `features` and rebuilds the local copy. It runs no code from it and never changes a checkout. It cannot stop to ask for a password |
| Read | Every script | Each card is checked again on this computer before a session sees it |

- A computer that is ahead of the remote, such as the owner's, reads its own copy.
- Offline, a computer uses its last copy and shows the copy's date after 7 days.
- A person without access to a feature's repo or registry still sees the card. `add` names the missing access. `add` writes no credential and no registry address into any file.
- A card that names a customer stays in `catalog/private/` on that computer and is never sent.
- The server should allow only the owner to push `features` and `main`. The scripts cannot enforce that; it is a server setting.
