# Feature library: audit of all applications

Date: 2026-12-23. Method: code reading by four read-only agents plus a direct check of Medusa and of the claims the plan depends on. No tests, sites, stores or builds were run. Customer projects have neutral labels here; the reports with full paths stay outside this repo, in the session's notes folder.

## 1. Result

211 features were judged: 27 Medusa plugins and 184 features in the other applications.

| Verdict (184 non-Medusa features) | Count | Meaning |
|---|---|---|
| Ready | 11 | Can be installed or called today, with meaningful tests in the code |
| Near | 47 | Small, named work left |
| Extract | 76 | Useful, but tied to one app; real work |
| Leave | 50 | Domain rules, superseded, frozen, third party, or licence limits |

The 11 ready features sit in five packages: TonalDepth (screens, charts, chat, flow canvas, app shell, Frappe bridge, Frappe theme app), Depot (file storage), and the feature-flag clients for Frappe, JavaScript and Rust.

"Ready" is a reading result, not a pass. No card or proof exists yet, so every feature starts at "draft".

## 2. What we built more than once

| Feature | Copies found | Best starting point |
|---|---|---|
| Spreadsheet or file import | At least 8 on Frappe; also in the POS, trading, field and lead desktop apps, and the marketplace store | No single winner. Combine the run and duplicate decisions of customer app S, the file reader and column matching of Quartermaster, and the dry run with rollback of the AMC app |
| Sign-in codes (OTP) | Schools, Assent, Convers8, Presence, the company website, the hub crates, one Flutter app | Schools on Frappe (17 tests); the website's version for Payload |
| Approvals | Marshall, My HR, Quotematch, Upkeep, Convers8, plus three non-Frappe apps | Marshall for the flow; My HR for the inbox screen |
| Audit log | Investment platform, Prora, Equisynt, the trading app, the marketplace store | Investment platform's hash-chained log, for Medusa and Postgres |
| Outbox and once-only actions | Hub app, AdSignal, Upkeep, Ergon, POS, hub SDK | Upkeep on Frappe; Ergon `account-core` for Rust servers |
| Guest links | Upkeep, AMC, customer app S, My HR, Quotematch | Upkeep |
| Resumable batch jobs | Supplychain, Distribution, Quartermaster, Leadtracker | Supplychain |
| Desktop updater | POS, trading app, voice app, field app, Offload, Nexus | POS (16 tests) |
| Encrypted local database | POS, trading app, field app, Ergon | POS; take the migration rollback from the trading app |
| WhatsApp on Frappe | Five stacks | Convers8 only; no card for the other four |
| KYC | Frappe KYC app, two Medusa plugins, the investment platform | Frappe KYC app; `kyc-india` for Medusa |

**One feature is already shared the right way: feature flags.** Frappe, JavaScript, Rust and Dart each have a small client for the same service, and three of the four are standalone packages. The library should copy this shape.

## 3. Medusa

- All 27 plugins install on their own. 26 declare what they provide; `surepass` declares nothing.
- **Six have tests that run against a real Medusa app or module:** `b2b-wholesale`, `b2b-sales`, `offline-sales`, `marketing`, `wallet-loc` and the ERPNext sync. The others test separate functions or components, and `media` has no tests.
- `reviews` has one test of its server logic. "Tested by hand" in the plugin README is not a repeatable proof.
- The marketplace store in production repeats about 17 plugin features in its own code. Newer plugin versions exist than some it runs.
- **No plugin covers these features of that store:** sellers and payouts, courier shipping, returns and refunds, membership plans, bulk product import, GST invoice documents, Google Merchant and Shopify sync.

## 4. Frappe

- **Four of our apps need more than they declare.** Assent and Setter need ERPNext. Smartflo needs ERPNext and Telephony. Wallet calls the bridge without declaring it. The KYC app probably needs ERPNext too; that is not proved.
- `ntfynext` and `mith_ntfy` are one repo in two folders. The installed app is `mith_ntfy`.
- Wallet's money tests are scripts that the normal test command does not run.
- My HR and customer app S keep about 17 files the same with a checking script. No single app owns them.
- Marshall's `main` holds the latest work of 2026-12-22, but its status file still says "not merged". Its full run must be confirmed.
- None of the ready or first-wave Frappe apps declares a Foreman gate, and only Marshall has release tags.

## 5. Other applications

| Group | State | Library value |
|---|---|---|
| POS | Pre-release | Receipt and label printing, updater, encrypted store |
| Field app | Active | Offline map packs, map and route maths, camera and scanner plugins |
| Trading app | Active, not deployed | Approvals, automation rules, webhooks: good designs, tied to trading |
| Ergon | Active | Server foundation, transactional mail |
| Holisto hub | Being replanned | Adapter SDK, after its protocol is frozen |
| Nexus, voice app, Flutter app | Active or quiet | Updater engine; audio plugin and sidecar runner; app shell |
| Company website (Payload) | Live | Messaging with OTP, consent and analytics, lead forms, learning engine |
| Investment platform (Medusa) | Live | Audit log, privacy erasure, messaging limits, two-person KYC review |
| Equisynt, Prora (NestJS) | Not deployed; Prora's type check fails | Reuse designs and test lists, not code |
| Molly | Paused | None for closed apps: AGPL licence |
| Tally sync, biometric tools, scrapers, OVO, content and infrastructure folders | Frozen, superseded or tools | None |

## 6. Limits of this audit

- Test counts show that tests exist, not that they pass. Most test bodies were not read.
- "Live" and "not deployed" come from handoff files, not from servers.
- Credential, company-record, tax, client and contact folders were skipped on purpose.
- Copy counts are lower limits. A feature with an unusual name may be missing.
