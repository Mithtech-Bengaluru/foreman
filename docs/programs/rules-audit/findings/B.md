# Rules audit B: stacks (read-only, 2026-12-20)

Scope: rules F, M, N, R, O, B (51 ids); six stack skills; six lesson files (not ui); 11 patterns. Baseline read, not re-run.
Nothing was edited except this file. Every "NEW:" text is a proposal for `node kit/scripts/rules.mjs edit <id> --text "…"`.

## Top findings
1. **Stale text (type 1/2):** F21 names `FrappeTestCase`, but the bench uses `IntegrationTestCase` in 3,427 files and `FrappeTestCase` in 417 (mostly third-party apps). M03 and the medusa skill detect v2 by package name, but v1 also uses `@medusajs/medusa`. The medusa skill gives `db:generate` for plugins, but the Medusa docs say plugins use `plugin:db:generate`. F05 says "customer_wallet exists" and the naming audit renames it. RG04, OG11, OG12, OG13, OG14, OG15 describe code that is fixed or gone.
2. **Sorting.md is wrong on F09:** it says the project template covers the vendored list. The installer block (`kit/install.mjs:212`) names `.claude/vendored.txt`, but only F09 gives the format (`apps/<app>/**`, `kit/tests/run.mjs:66`). Keep F09 and add the format.
3. **Safety list:** `kit/foreman.mjs:47` lists F16, F17, F22 and B01 to B04 as safe rules that Foreman cannot switch off. Do not retire or move them. F22 is cited in `kit/lib/guard.mjs:191`; F27 in `kit/scripts/frappe-docs.mjs` and the tests; F28 in `kit/templates/brief.md:33`; R01 in `kit/tests/run.mjs:1181`. A retire needs those edited in the same commit.
4. **Only F22 has a `check:` label.** Real enforcers exist for more rules: M09 (guard asks on `medusa db:migrate`, denies production: `guard.mjs:243,271`, 2 denies in the log), M11 (guard asks on publish), F15 and F16 (Frappe Semgrep rules run by `check-changed.mjs`), F13 (none yet). `check-changed.mjs` is missing from the enforcer list in `kit/rules/README.md`, so `--strict` would refuse the label. Add it to the list first.
5. **Lessons are mis-filed and carry fixed bugs.** `other.md` is mostly kit-internal or UI or game lessons, not Go, Flutter, Python, TDL or Docker. `rust.md` holds routing (RG04), worker (RG09), UI (RG10) and enterprise (RG03, RG12, RG15) lessons. 14 lessons look stale or fixed (table below).
6. **`ste.mjs` does not read lessons or patterns** (it reads bullets only). A scratch run with its own `problems()` found 69 sentences over limit in lessons and 6 in patterns (list below).
7. **No usage evidence for lessons.** `~/.claude/foreman/usage-index.json` does not exist, so type 5 cannot be judged for lessons. Run Foreman, Analytics once, then re-check before any retire by use.
8. **B03 conflicts with Frappe practice** ("never floats for quantities"; ERPNext uses Float fields and `flt()`). B12 may conflict with our own `mithusa-gst-india` plugin (GST at Medusa checkout). Both are safety wording: owner decides.
9. **Skill cost:** `frappe-dev/SKILL.md` is 860 words, the second largest after orchestrate. The proposals below cut about 150 words (860 to about 710) with no loss of duty.

Failure types: 1 stale name or fact, 2 text against code, 3 repeat or conflict, 4 against STATUS Decided, 5 evidence of use, 6 cost, 7 gap, 8 wording.
Type 5 for every rule: the guard log (308 entries) has no event tagged F, M, N, R, O or B except F22 (0 hits; 5 asks "bench migrate inside a nested shell"), M09 (2 production Medusa denies), and E10, E01, E03, E28 events that these rules lean on. Rows say "no log hit" only where it matters.
Sources cited as "sorting" are `docs/programs/kit-rules-review/sorting.md`; "second-cut" is `second-cut.md`. I do not redo their open suggestions; I mark where I agree or differ.

## 1. Rules

| id | failure types | evidence | verdict | exact new text |
|---|---|---|---|---|
| F01 | 1, 3, 8 | `14-frappe.md:5-6`; `docs/naming-audit.md:9-22` lists 13 apps without the prefix; sentence 2 has 27 words | reword | NEW: Name every new Mithtech app `framith_<name>` in snake_case. Show users only the product name. Example: `framith_tradedeal` shows "Trade Deal" in app_title, labels, page titles and the README. Rename an existing app only in a rename program (P17). |
| F03 | 3, 8 | `14-frappe.md:8-9` (30 words); repeats E03, `templates/CLAUDE.frappe.md` "Generic vs customer apps", pattern customer-print-format step 1 | reword; drop the template line | NEW: Apply E03 with the customer app `framith_<customer>`. It holds only that customer's Custom Fields, Property Setters, print formats, workspaces, fixtures and small overrides. Its required_apps lists the generic apps. Never put a customer check in generic code. Never fork a generic app per customer. |
| F19 | 3, 8 | `14-frappe.md:11-12`; pattern new-setting steps 1-3 repeat half of it; "Use naming series" has no object | reword | NEW: Keep each app's settings in one Single Settings DocType. Hardcode no setting. Wrap user-facing strings in _(). Give each new DocType a naming series. |
| F05 | 1, 3, 8 | `14-frappe.md:14-15` (34 words); `catalog/customer_wallet.json`; `docs/naming-audit.md:14` renames it `framith_wallet`; the catalogue already answers "what exists" (E01) | reword; cut the two examples | NEW: Apply E01 with these owners. The owners are ERPNext for Company, Customer, Supplier, Item, Item Group, UOM, Price List, Employee, Address, Contact, Account, Cost Center, Warehouse and tax templates. HRMS, India Compliance and our framith_ apps own their own masters. Use Link fields, and fetch_from for read-only display. |
| F06 | 3 | `14-frappe.md:17-18`; lesson FG78 shows the failure (stored counter drifted) | keep | (no change) |
| F07 | 3, 8 | `14-frappe.md:20-21`; passive in sentence 2 (baseline); half repeats E01 | reword | NEW: Extend before you create: Custom Fields, Property Setters, doc_events, override_doctype_class, hooks, standard reports, Print Designer, Workflows. Create a DocType only when you cannot extend one. |
| F09 | 2, 3, 7 | `14-frappe.md:23-25`; `guard.mjs:305-311` reads `.claude/vendored.txt`; `install.mjs:212` only names the file; format shown only in `tests/run.mjs:66`; sorting says "goes" and is wrong | keep (ref); add the format | NEW: List every vendored app in `.claude/vendored.txt` as `apps/<app>/**`; the guard blocks edits there (E09). Every other app is OWN. |
| F10 | 3, 6, 8 | `14-frappe.md:27-28` (33-word sentence); mapping from item to place repeats pattern package-site-customisations step 4; used by frappe skill line 18 | reword (cuts about 35 words) | NEW: Make site-only changes (Custom Fields, Property Setters, Server and Client Scripts, Customize Form) freely while you work. Before production, package this task's changes in the owning app, and test them on a fresh site. Steps: `<kit>/patterns/package-site-customisations.md`. |
| F11 | 3 | `14-frappe.md:30-32`; pattern package-site-customisations steps 2, 3, 7 say the same (suggest per item, never in bulk, remove copy only on yes) | retire (merge into the pattern); change `frappe-dev/SKILL.md:18` to "apply rules F10 and F13, then follow the pattern" | reason for `retire`: text sits in `patterns/package-site-customisations.md` steps 2, 3, 7 |
| F12 | 8 | `14-frappe.md:34-36`; "older app" is vague; no log hit | keep (ref); small reword | NEW: Before you change an app without the `framith_` prefix, report what it holds and the risk. Change it only with an approved plan, a backup and a trial on a site copy. |
| F13 | 2, 7 | `14-frappe.md:38-39`; `dupcheck.mjs:76` reads `fixtures/custom_field.json` but not the filter; no check for blanket fixtures; lessons FG54, FG70 | keep; add report-only check | add report-only check: in `check-changed.mjs`, flag an added `fixtures` entry in hooks.py for "Custom Field" or "Property Setter" that has no `filters`. Then `rules.mjs edit F13 --check "check-changed.mjs (report only)"` after the enforcer list names it. |
| F14 | 3 | `14-frappe.md:41-42`; B08 repeats "safe to run twice" | keep | (no change) |
| F15 | 3, 7, 8 | `14-frappe.md:44-45` (sentence 2 has 24 words); "never call get_doc inside a loop" repeats B10; Frappe Semgrep rule `frappe-sql-format-injection` already reports SQL built from strings (`semgrep-frappe/rules/security/sql.yml`) | reword; add check label | NEW: Query with frappe.qb, or with get_all and explicit fields. Never concatenate SQL. Apply B10: never call get_doc inside a loop. Prefer db.get_value, bulk operations and idempotent frappe.enqueue jobs. Cache hot reads with frappe.cache. Add search_index to filtered fields. Check label: `check-changed.mjs (Frappe Semgrep rules, report only)`. |
| F16 | 3, 7 | `14-frappe.md:47-48`; safe rule (`foreman.mjs:47`); lessons FG33, FG34, FG35 show role-only checks leaked records (real incidents) while the rule says only "Apply B02"; Semgrep rules `relaxed-permissions`, `missing-argument-type-hint` report | reword (add the record check) | NEW: Apply B02 in every whitelisted method: check permission on the record the caller names, not only the role. Use ignore_permissions only with a comment that says why. Use roles and User Permissions, never hardcoded users. Respect company filters. |
| F17 | none | `14-frappe.md:50-51`; safe rule; no check; lesson FG41 and FG07 are neighbours | keep | (no change) |
| F20 | 3 | `14-frappe.md:53-55`; M11 is the Medusa twin; lesson FG56 (uninstall tests) | keep (ref) | (no change) |
| F21 | 1, 3 | `14-frappe.md:57-58`; bench uses `IntegrationTestCase` in 3,427 files against 417 for `FrappeTestCase`; the frappe skill Gate bullets and E06 cover the commands; pattern field-on-standard-master step 5 also names `FrappeTestCase` | reword; fix the pattern the same way | NEW: Apply E06 with a test class for every DocType you change. Use the test base class the app already uses (`IntegrationTestCase` in Frappe 16). |
| F22 | 2, 3 | `14-frappe.md:60-62`; `guard.mjs:188-192` (deny non-dev, allow dev); cited in the guard deny text and `foreman.mjs:47`; E28 repeats it; log: 0 F22 denies, 5 nested-shell asks | keep (cheap, cited by code) | (no change) |
| F23 | 3 | `14-frappe.md:64-65`; the skill Gate bullet "Build: `bench build --app <app>`" and `templates/CLAUDE.frappe.md` Gate already carry it | retire; skill Gate bullet becomes "Build only the app you changed: `bench build --app <app>`." | reason for `retire`: the frappe skill Gate section has the command |
| F24 | 3, 7 | `14-frappe.md:67-69`; `templates/CLAUDE.frappe.md` Gate says "Before release: driftcheck"; nothing runs the weekly check | retire after the template line says "and weekly on live customer sites" | NEW (template Gate line): Before release, and weekly on live customer sites: `node <kit>/driftcheck.mjs {{DEV_SITE}}` and `node <kit>/dupcheck.mjs` |
| F25 | 3, 8 | `14-frappe.md:71-73`; passive (baseline); exception to E32 | keep (ref); reword | NEW: Keep a generic app on a feature branch. Merge it only when you have built and tested every requirement ID in its approved spec. This is the exception to E32. |
| F26 | 3, 6 | `14-frappe.md:75-77`; P04 gives each program its own site; lessons FG09, FG20 are the same area; rare | move to reference (`--ref`) | NEW (unchanged text, add `- ref: true`): Reuse one demo or dev site. Create a new site only when the work conflicts with what is on it, or for a program (P04). |
| F27 | 2, 6, 8 | `14-frappe.md:79-81` (about 150 words, the largest stack rule); `frappe-docs.mjs:1-6` already says it lists same-name apps, reads once per session, exit 3 offline; cited by the script and tests | reword (cuts about 50 words) | NEW: Before you plan an M or L task on a Frappe app (ERPNext and HRMS included), search the current official docs. Run `node <kit>/scripts/frappe-docs.mjs search <term>`. Read only its pages, with `get <url>`. Never plan a Frappe feature from memory. Skip this for S. Name the pages and the installed Frappe version in the plan. If core or an installed app has the feature, reuse it (E01) and say how ours differs. If docs.frappe.io is unreachable, use the bench source and say so. |
| F28 | 2, 7 | `14-frappe.md:83-85`; cited in `templates/brief.md:33`; the guard has no `frappe.init` rule (grep of `lib/` and `hooks/` finds none) | keep; add report-only check | add report-only check: in `check-changed.mjs`, flag an added `frappe.init(` or `frappe.connect(` outside a test file. |
| M01 | 1, 3 | `15-medusa.md:5-6`; `docs/naming-audit.md` "10 plugins break the rule" | reword ("new") | NEW: Name every new Mithtech plugin, module or extension `mithusa-<name>`. Show users only the product name in admin labels, page titles and the README. |
| M03 | 1, 2, 3 | `15-medusa.md:8-9`; `medusa-dev/SKILL.md:9` detects the version by `@medusajs/medusa` or `@medusajs/framework`, but v1 also uses `@medusajs/medusa`, so the name does not tell v1 from v2 (sorting says "goes"; I keep it and fix it) | reword | NEW: Read the Medusa version in package.json (`@medusajs/medusa` or `@medusajs/framework`; 2.x is v2). These rules are for v2; say so when a project is v1. |
| M04 | 3 | `15-medusa.md:11-12`; skill steps 3 and 4 (`medusa-dev/SKILL.md:11-12`) repeat it | keep; merge the skill steps | NEW (skill step 3): Check the places of rule M04, and grep the catalogue: `rg -i '<term>' <kit>/../catalog/`. (drop step 4 and the stale plugin list in step 3) |
| M05 | 8 | `15-medusa.md:14-15` (31 words, baseline) | reword | NEW: Apply E03 in this order. First the module or plugin that owns the domain, then a generic mithusa- plugin, then the customer project's src/. Use `mithusa-<customer>` when several of their stores share the code. |
| M06 | 3, 8 | `15-medusa.md:17-18` (21 words); E09 also forbids editing `@medusajs` core | reword | NEW: Extend core, never fork it. Use module links, workflow hooks and steps, subscribers, src/api routes, admin widgets, and Query for cross-module reads. |
| M08 | 3 | `15-medusa.md:20-21`; patterns medusa-admin-widget step 3 and webhook-in-out step 2 repeat the idea | keep | (no change) |
| M09 | 2, 7 | `15-medusa.md:23-24`; `guard-rules.json` bashAsk "a Medusa migration needs your yes unless local"; `guard.mjs:271` denies production (2 denies in the log); `medusa-dev/SKILL.md:15` lacks `plugin:db:generate` | keep; add check label; fix the skill | `rules.mjs edit M09 --check "guard (Medusa migration asks; production blocked)"`. NEW (skill Commands bullet): In a plugin, generate with `npx medusa plugin:db:generate`; run `db:migrate` in the app that installs the plugin. |
| M10 | 3, 7 | `15-medusa.md:26-27`; pattern webhook-in-out step 1 repeats "verify the signature"; strict TypeScript has no check | keep; add report-only check | add report-only check: flag an added `: any` or `as any` in `.ts` files in `check-changed.mjs`. Rule text stays. |
| M11 | 2, 8 | `15-medusa.md:29-31` (ref); "with your own npm config" is unclear; guard asks on publish (`guard-rules.json` bashAsk); lessons FG72, FG68 (private registry in fresh worktrees) | keep (ref); reword; add check label | NEW: Publish plugins as `@mithtech-medusa/mithusa-<name>` to the private registry. Commit an npm config that names the scope registry, with no token (E10). Use semver, @medusajs/* as peerDependencies, a README and a CHANGELOG. Check label: `guard (publish asks)`. |
| N03 | 3, 7 | `16-nextjs.md:5-6`; the web template Gate line has lint, types and tests only; the rule adds formatter, accessibility and performance; sorting: "goes after each site's gate runs all of it" | keep until the template names them, then retire | NEW (template `CLAUDE.web.md` Gate): `node <kit>/scripts/gate.mjs` (`.claude/gate`, else lint, type and test scripts). The gate must also run the formatter and the accessibility and performance checks. |
| N04 | 1, 7 | `16-nextjs.md:8-9`; "the SEO checks" are defined nowhere in the kit (grep of rules, skills, templates, scripts); lesson NG17 (closing a moved route with 410) | reword | NEW: Change no URL on CMS and marketing sites. Keep the project's SEO checks passing. |
| R01 | 3 | `18-rust.md:5-6`; `templates/CLAUDE.rust.md` "Core crates stay generic"; `tests/run.mjs:1181` edits R01 (keep the id) | keep; add report-only check | add report-only check: in the Rust gate, `cargo tree -p <core crate>` must list no network crate; list the core crates in `.claude/gate` or the template. |
| R02 | 2, 7 | `18-rust.md:8-9`; sorting says Clippy covers both (lints `unwrap_used`, `todo`) | reword; add check | NEW: Use no `unwrap` or `todo!()` on feature paths. Set the Clippy lints `unwrap_used` and `todo` in the workspace file. add report-only check: flag an added `.unwrap()` or `todo!(` outside tests in `check-changed.mjs`. |
| R05 | 7 | `18-rust.md:11-12`; no check for stale generated types; lessons RG01, RG06 | keep; add report-only check | add report-only check: after the build, `git status --porcelain` on the generated types folder must be empty. |
| O01 | 3, 8 | `19-other.md:5-6`; `other-stack/SKILL.md:9-10` repeat both halves; `gate.mjs:36` has `--init` | reword; trim the skill | NEW: If the project names no gate, run `gate.mjs` and check the gate it works out. Offer to save it with `--init`. Read the official docs before you use an unfamiliar API. (skill step 1 becomes "Apply rule O01.") |
| B01 | none | `20-enterprise.md:5-6`; safe rule; no check | keep | (no change) |
| B02 | none | `20-enterprise.md:8-9`; safe rule; F16 points here | keep | (no change) |
| B03 | 3, 7 | `20-enterprise.md:11-12`; safe rule; ERPNext uses Float fields and `flt()` everywhere, so "never floats for quantities" breaks in every controller | keep, owner to decide the reword | NEW (owner decision): Store money and quantities as decimals or integer minor units. In Frappe, use Currency and Float fields with their precision, and round with flt(value, precision). Do no money math in the UI. |
| B04 | none | `20-enterprise.md:14-15`; safe rule; F17 and lesson FG07 (amend) agree | keep | (no change) |
| B05 | none | `20-enterprise.md:17-18`; pattern webhook-in-out step 3 repeats it | keep | (no change) |
| B06 | none | `20-enterprise.md:20-21`; pattern webhook-in-out steps 1 and 3 repeat it | keep | (no change) |
| B07 | none | `20-enterprise.md:23-24`; lessons EG05, RG15 | keep | (no change) |
| B08 | 3 | `20-enterprise.md:26-27`; E28 yes already inside; lessons FG21, FG22, FG31, FG32, FG37 carry the release detail | keep | (no change) |
| B09 | 3, 8 | `20-enterprise.md:29-30` and B13 overlap; sorting says B13 goes into B09; E10 already covers secrets in logs | reword (absorbs B13) | NEW: Mask personal data in logs. Mask secrets and personal data by field where the design allows it, not by patterns over free text. |
| B10 | 3 | `20-enterprise.md:32-33`; F15 repeats the loop half (fixed above by pointing to B10) | keep | (no change) |
| B12 | 3, 7 | `20-enterprise.md:35-36`; the catalogue has `mithtech-medusa__gst-india` (GST at Medusa checkout, invoices from ERPNext), so "Medusa never recalculates statutory tax" may not match it | keep; owner to confirm what the plugin does | NEW (only if the plugin computes GST): Calculate Indian tax only with India Compliance, or with a tax provider that follows its rules (`mithusa-gst-india` at Medusa checkout). When Medusa connects to ERPNext, ERPNext owns invoices and statutory tax. |
| B13 | 3 | `20-enterprise.md:38-40`; merged into B09 above; lesson EG02 teaches pattern masking safely, so B09 must not forbid all patterns | retire (merge into B09) | reason for `retire`: text now in B09 |

## 2. Skills (cost and text)

| skill | failure types | evidence | verdict | exact new text |
|---|---|---|---|---|
| frappe-dev | 1, 2, 6, 8 | 860 words; `SKILL.md:18` names F11; `:21` "Exit 4 means a full migrate is needed" is passive; `:11-12` Gate step repeats E01 | reword and trim to about 710 words with the rule changes above | NEW (line 21): Exit code 4: run a full migrate. NEW (line 18): Then apply rules F10 and F13, and follow the pattern. NEW (Gate, build bullet): Build only the app you changed: `bench build --app <app>`. The generated block loses F11 and F23, F26 moves to the reference, F27, F10, F05 shrink. `reference.md` (3,448 words) stays on demand: no change. |
| medusa-dev | 1, 2, 8 | 376 words; step 3 has 21 words and a plugin list that the catalogue already holds; `:15` lacks `plugin:db:generate` (Medusa docs: "For plugins, use the plugin:db:generate command") | reword | NEW (step 1): Detect the version (rule M03). NEW (steps 3 and 4 merged): Check the places of rule M04. Grep the catalogue: `rg -i '<term>' <kit>/../catalog/`. NEW (Commands): add the `plugin:db:generate` bullet from M09. |
| nextjs-js | 3, 7 | 149 words; description promises Next.js and Payload, but the rules say nothing of either; step 2 repeats N03 | keep; no new rule without use data | (no change). Candidates if lesson use shows up: NG01 (read every `migrate:create` statement) and NG21 (a passing build can hide broken pages). |
| rust-dev | 3 | 159 words; Gate line repeats `templates/CLAUDE.rust.md` and E06 | keep | (no change) |
| other-stack | 3, 7 | 163 words; steps 1 and 2 repeat O01; the description names Tally TDL and Docker/k3s, and no rule or lesson covers TDL; guard covers Docker and kubectl asks (`guard-rules.json`) | reword | NEW (step 1): Apply rule O01 (route `unfamiliar`). Grep the index (`.claude/index/other.txt`) and the catalogue first. |
| enterprise-core | 3 | 302 words; line 8 matches `routing.json` (`critical`, floors); `reference.md` 190 words | keep | (no change) |

`ref: true` candidates: F26 (yes), F24 (retire instead), F09 (already). Nothing in the medusa, nextjs, rust, other or enterprise skills is large enough to move.

## 3. Lesson files and patterns (one row per file)

| file | failure types | evidence | verdict | exact new text |
|---|---|---|---|---|
| `lessons/frappe.md` (88) | 1, 3, 5, 8 | 38 sentences over limit in 30 lessons (list below); merge groups below; FG70 is not an instruction; FG43 and FG68 carry a path and a machine word; no usage index | merge 9 lessons into 4; retire FG70; reword the 30 | see section 4 |
| `lessons/enterprise.md` (5) | 7, 8 | EG06 over limit; gap: RG03, RG12, RG15 belong here | keep; receive 3 from rust.md | see section 4 |
| `lessons/medusa.md` (1) | none | MG01 clean | keep | (no change) |
| `lessons/nextjs.md` (36) | 1, 3, 8 | 13 sentences over limit in 11 lessons; NG05 to NG06, NG08 to NG14, NG23, NG24, NG26 are screen or TonalDepth lessons; NG11 repeats E25 and the coding-folder CLAUDE.md "one version" decision | retire NG11, NG13; move the screen group to the ui lessons; reword 11 | see section 4 |
| `lessons/rust.md` (17) | 1, 3, 8 | RG04 fixed in code (`hooks/route-guard.mjs:59` strips trailing punctuation); RG09 is orchestrate; RG10 is UI; RG03, RG12, RG15 are enterprise; 6 over limit | retire RG04; move 5; reword 6 | see section 4 |
| `lessons/other.md` (26) | 1, 3, 8 | only OG08, OG18 fit "Go, Flutter, Python, TDL, Docker/k3s"; OG01, OG09, OG11 to OG16 describe fixed kit code or removed registry code; 9 over limit | retire 8, merge 2, move 7; see section 4 | see section 4 |
| `patterns/customer-print-format.md` | 1, 3, 8 | step 2 says `standard` = Yes; lesson FG53 says keep the template in the app and make each Print Format a stub written on migrate; L6 over limit | reword step 2 | NEW (step 2): Build with Print Designer or a Jinja print format. Keep the template in the app. Make the Print Format record a stub that includes it, written on migrate (FG53). Set `module` to the customer app module. |
| `patterns/field-on-standard-master.md` | 1 | step 5 names `FrappeTestCase` | reword | NEW (step 5): Run `node <kit>/dupcheck.mjs` and a test class for the master (F21). |
| `patterns/marketing-content-tracking.md` | 1, 3, 7 | project-specific (names `mithtech-marketing`, `leadtracker/...` paths and the Lead Tracker site); no stack skill loads it; the creative skill does not name it | move to that project's docs; keep a one-line pointer in the creative skill | no new kit text; owner to approve the move |
| `patterns/medusa-admin-widget.md` | 2 | `defineWidgetConfig` and `plugin:build` not re-checked with the docs in this audit | keep | (no change) |
| `patterns/medusa-link-core-model.md` | 2 | Medusa docs confirm `db:sync-links` and that `db:migrate` also syncs links (step 3 correct) | keep | (no change) |
| `patterns/new-setting.md` | 3 | repeats F19 | keep | (no change) |
| `patterns/package-site-customisations.md` | 3, 8 | gets F11 (retired) as its owner; L6 and L8 over limit | keep; reword 2 sentences | NEW (step 6): Test on a fresh site: install the app, then check that the items exist and work. NEW (step 2): Show the list with the suggested app per item. Use the generic `framith_<product>` app if other customers could use it. Else use `framith_<customer>`. On a live customer site, use the customer app. Give the reason per item. |
| `patterns/rename-across-apps.md` | 3, 8 | cites P17 (second-cut suggests moving P17 into it); FG10 is the Frappe order for step 5; L9 and L10 over limit | keep; absorb FG10 | NEW (step 5): Stored data (DocType, field, setting or table name): write a patch that is safe to run twice. Example: `frappe.rename_doc` or `rename_field`. For an app rename: add the new package beside the old one. Switch the dependents, rename each site and migrate. Then remove the old package. Rehearse it on a throwaway site. Back up first; production data needs the user's yes. |
| `patterns/report-on-existing-data.md` | 3 | repeats F15 | keep | (no change) |
| `patterns/scheduled-job.md` | 3 | repeats B06 and F14 | keep | (no change) |
| `patterns/webhook-in-out.md` | 3 | repeats B05, B06, M10 | keep | (no change) |

## 4. Lesson details (ids)

Wording: 69 sentences over limit in these ids. Rewrite each as one instruction of at most 20 words and one cause of at most 25. `ste.mjs` should read lesson and pattern lines (`kit/scripts/ste.mjs` takes bullets only); that is a report-only change.
- frappe: FG10 FG17 FG22 FG23 FG24 FG26 FG28 FG34 FG35 FG42 FG44 FG45 FG46 FG48 FG54 FG58 FG61 FG67 FG69 FG70 FG72 FG73 FG74 FG75 FG76 FG78 FG79 FG80 FG84 FG87
- nextjs: NG10 NG11 NG12 NG16 NG18 NG20 NG24 NG26 NG31 NG32 NG34
- other: OG04 OG10 OG13 OG19 OG20 OG23 OG25
- rust: RG05 RG07 RG09 RG13 RG15 RG16
- enterprise: EG06

Merges (each pair keeps the id on the left; retire the rest):

| keep | retire | exact new text |
|---|---|---|
| FG34 | FG33, FG35 | Probe every whitelisted method that takes a record name as a second user. Test reads and writes, with commits and mail blocked, then roll back. Repeat the probe in the rehearsal on a copy of production data. Methods that check only a role let a user read or change any record, and tests of lists and forms miss it. |
| FG48 | FG44 | Clear a shared cache after commit, never inside the open transaction. Store a rebuilt cache only if a build on a fresh connection agrees. Also require that the token renewed by each clear is unchanged (WATCH). Another worker can refill a shared Redis cache with old rows, even after the clear. |
| FG58 | FG23, FG81 | Save a copy of the bench app list before you add an app or install requirements. Append with a leading newline, and install server dependencies app by app. Afterwards check that each entry imports, and compare the list with the copy. A new app, a joined line or a full requirements install can rewrite the list with names that do not import, and that breaks every bench command. |
| FG85 | FG59 | Pin every setting a test needs in setUp. Reset cache-backed counters in setUp, and restore changed Single values with addCleanup and clear_cache. Rate-cap counters in Redis and cached Single settings survive a Frappe test rollback, so tests leak into each other. |
| FG64 | FG47 | Run the gate on a fresh copy of the committed version and of the prepared test site. Give the copy the same installed apps as production, and carry the encryption key. A checkout with an uncommitted file, or a site with setup-rehearsal data or no key, gives false results. |
| FG51 | FG18 | A DocShare grants access after has_permission hooks run, so a hook cannot narrow it. Re-check content in a doc_events validate hook. Remove the share right from scoped roles, or refuse shares to users the hook denies. Test sharing in every permission matrix. |
| OG07 | OG06 | Remove every manual step before maintenance starts. Arm a server timer that rolls back and reopens without any session. A rollout held seven sites in maintenance for hours while a hook-blocked step waited on a person. |
| OG01 | OG09 | retire both: `FOREMAN_NO_BACKGROUND` exists (`hooks/session-start.mjs:22`, `tests/run.mjs:19`) and `tests/tmp.mjs:23` retries the delete; the bugs are fixed |
| FG10 | (pattern) | merge into `patterns/rename-across-apps.md` step 5 (text above), then retire FG10 |

Retire (fixed in code, or code removed):
- FG70: not an instruction ("Moved the fields into the fixture…"); F10 and F13 cover it.
- RG04: `hooks/route-guard.mjs:59` strips trailing punctuation.
- OG11: `scripts/ship.mjs:86` runs `remote set-head origin --auto`.
- OG12, OG13: no registry code remains (`repos.json`, `writeRegistry` find nothing in `kit/`).
- OG14, OG15: "Fixed in kit PR 21"; `scripts/ship.mjs:91,100` hold the fixes. Not instructions.
- OG16: history of one clean-up; the consolidate skill owns branch triage.
- NG11: E25 and the coding-folder CLAUDE.md state it (decision 2026-11-21).
- NG13: belongs to the design-system repo's own file, not to consumers.

Move (out of this scope, so I list only the target):
- to `lessons/ui.md`: NG05 NG06 NG08 NG09 NG10 NG12 NG14 NG23 NG24 NG26, OG02 OG03 OG04, FG60 FG61 FG66 FG74 FG75 FG87, RG10.
- to `lessons/enterprise.md`: RG03 RG12 RG15.
- to the orchestrate skill's lessons: RG09 (owns block), OG26 (kit script).
- to the creative skill: OG10 (owner rule on where videos go; it is a rule, not a lesson).
- to a project-level note, not the kit: OG05, OG19 to OG23, NG25 NG28 to NG32 (single-project games, audio and 3D).

Other notes on lessons:
- Release window: FG21, FG22, FG31, FG32, FG37, FG88, OG07 together describe one procedure. Propose one new pattern `patterns/frappe-release-window.md` (needs the owner's yes: a new file). B08 already points to rehearsal.
- Likely to go stale on an upgrade (type 1): FG39 and FG40 (HRMS 16), FG06 (Frappe 16), NG22 (Node 26), NG35 (Expo 58), RG02 (Android API 37), RG07 (Ory v26). Re-check at the next major upgrade.
- Machine words in text: FG68 "from the Mac" and FG43 `frappe16/env/bin/python`. NEW (FG43): Use the bench env python (`<bench>/env/bin/python`) for compile or lint checks. System python3 cannot compile framith apps: they use Python 3.14 unparenthesized except clauses (PEP 758). NEW (FG68, first sentence): Restore the symlink before the merge, re-link it after, and copy the private package folder over from the dev computer.
- The `source:` field names about 25 projects (for example flowmentor, merqPOS, ergon, Nexus, Holisto-IEP, polemarch). The project rule bars customer names in this repo. I cannot tell customers from internal projects. **For you:** say which names are customers, then the `source:` values can become a generic label.

## 5. Report-only checks proposed (none blocks)

All go in `check-changed.mjs` or the stack gate, report only, and need the enforcer list in `kit/rules/README.md` and `rules.mjs` to name `check-changed.mjs` first.
1. F13: fixture entry for Custom Field or Property Setter without `filters`.
2. F28: added `frappe.init(` or `frappe.connect(` outside tests.
3. M10: added `: any` or `as any`.
4. R02: added `.unwrap()` or `todo!(` outside tests.
5. R01: `cargo tree` of each core crate shows a network crate.
6. R05: generated TypeScript types differ after the build.
7. `ste.mjs`: read lesson and pattern lines.
8. `rules.mjs --check`: report a `Retired` id still cited in `kit/` (finds F22-type references before a retire).

## 6. Corrections to earlier reviews

- sorting F09 "goes": wrong, see top finding 2.
- sorting M03 "goes": the version test in the skill is wrong, so keep M03 and fix its text.
- sorting F21 "joins the Gate section": the rule is the only place that asks for a test per DocType; keep it.
- sorting B13 "goes into B09": agreed, text above.
- second-cut E-rule text unchanged by this audit.

## 7. Open for the coordinator

- Owner: B03 and B12 wording (safety rules, no change without a yes).
- Owner: which `source:` names are customers.
- Owner: approve `patterns/frappe-release-window.md` and the move of `marketing-content-tracking.md` to its own project.
- Worker: apply the rule edits through `rules.mjs`; fix `foreman.mjs:47` and the guard text only if F16, F17, F22, B01 to B04 ever change.
