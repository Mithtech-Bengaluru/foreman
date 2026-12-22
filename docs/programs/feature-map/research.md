# Stop rebuilding what exists: research and recommendation

> **Update 2026-12-22:** the owner chose whole tested features over the small shared blocks recommended below. The current plan is [plan.md](plan.md). The findings here still hold; Option D and its pilot do not. Sources behind the change: [Salesforce](https://developer.salesforce.com/docs/atlas.en-us.api_meta.meta/api_meta/meta_deploy_run_local_tests.htm) (installed package tests are skipped), [OCA](https://github.com/OCA/odoo-community.org/blob/master/website/Contribution/oca_module_lifecycle_development_status.rst) (trust levels), [Azure Verified Modules](https://azure.github.io/Azure-Verified-Modules/overview/introduction/) (owners and deployment tests), [Ariane 5 report](https://csapp.cs.cmu.edu/2e/docs/ariane5rep.html) (write limits down), [agent skill study](https://arxiv.org/html/2612.01715) (tell agents what to read).

Date: 2026-12-22. Status: research only. Nothing is built or approved.
Customer apps have neutral labels ("customer app S"). Paths start at `frappe16/apps/` unless stated.

## 1. Answer

**Build a small shared app of tested building blocks. Generate the map from it. Do not write a feature map by hand.**

- The main gap is that sessions do not look, and that there is little shared code to call. A map alone fixes neither.
- Frappe apps "in minutes" is realistic for small record-keeping apps, after the blocks exist. It is not realistic for apps with their own business rules.
- In three sampled apps, 8% to 23% of the server code looks like a reuse candidate. The rest is mostly that app's own logic.
- Start with a pilot of three blocks and one test app. Stop if it does not beat the current way.

## 2. What our own code shows

### 2.1 The same things are built again

| Building block | Evidence | Read or counted |
|---|---|---|
| Resumable batch job runner | `framith_distribution/.../distribution_core/jobs.py` (added 2026-11-14) and `framith_supplychain/.../jobs/runner.py` (added 2026-11-15). Both define `run_batched`, a saved position and one commit per batch. Each has its own DocType: Distribution Job Run, SC Job Watermark | Read |
| Create roles at install | Same loop in `framith_adsignal`, `framith_quotematch`, `framith_leadtracker`, `framith_distribution`, `framith_presence`, `ntfynext` | Read (6) |
| Phone number clean-up | Up to 19 functions in 10 apps. Six were read: they follow different rules (see below) | Counted; 6 read |
| Safe error logging (mask personal data, never hide a deadlock) | `framith_marshall/.../safe.py` says it was lifted from `framith_leadtracker/.../safe.py`. The two files now differ | Read |
| Outgoing queue with retries | Conversion Outbox (`framith_adsignal`), Pipeline Outbox (`framith_leadtracker`), Upkeep Outbox (`framith_upkeep`); `medusync/outbound.py` has its own retries | DocTypes listed |
| Retry delay | 9 functions in 7 apps | Counted |
| Webhook signature check | 21 name matches in 8 apps | Counted |
| Row-level access query | 82 name matches in 15 apps. Many hold real business rules, so only the frame is reusable | Counted |

"Counted" means a search by function name. It includes some false matches, so treat these numbers as upper limits.

**Copies drift into different behaviour.** For a number with no country code:
- `framith_schools` keeps the last 10 digits.
- `framith_distribution` keeps the number as typed, without spaces.
- `framith_upkeep` returns nothing unless a default country code is set.
- `framith_amc_service` uses the `phonenumbers` library and a default region.

These can fail to match the same person across apps. Some differences may be intended.

**Exact copies are concentrated.** I compared every function of 6 lines or more, without tests:
- Customer app S and `framith_schools` share about 24,200 lines. That is 32% of the function code in `framith_schools`.
- Customer app S and `framith_myhr` share about 1,000 lines.
- Most other apps share under 2%. The usual problem is the same idea written again, which name or text comparison misses.

### 2.2 Sessions do not look first

I searched the session logs of the Frappe bench, 2026-09-17 to 2026-12-22, for tool calls that touch the index or catalogue.

| Session type | Edited app code | Of these, touched the index | Of these, touched the catalogue |
|---|---|---|---|
| Main sessions | 383 | 46 (12%) | 1 |
| Sub-agents | 165 | 31 (19%) | 0 |

- The `frappe-dev` skill asks for both checks before every build. The rule exists; the behaviour does not.
- Limit: a coordinator may have looked and passed the answer in a brief. Older sessions also predate the current index.

### 2.3 What the current tools cannot see

| Tool | Checked fact | Gap |
|---|---|---|
| `catalog/*.json` | 36 entries: 23 Frappe, 10 Medusa, 2 web, 1 Rust. No proof. Only Presence lists an API | 20 of the 30 `framith_` folders on the bench have no entry |
| `kit/index.mjs` | Lists DocTypes, fields, hooks, reports, workspaces, print formats | No Python functions, so it cannot show the job runner's API or phone clean-up. The text file is 3 MB: search only |
| `kit/dupcheck.mjs` | Compares names of DocTypes, fields and models | Blind to repeated functions. No hook runs it |
| `kit/scripts/test-changed.mjs` | Runs tests for changed files. Skips a repeat on the same code within 2 hours | The pass belongs to one repo state, not to a feature |

### 2.4 Corrections to the side chat

- The frappe16 index was built on 2026-12-05, not 2026-11-08. The folder date misled. I found 5 index folders in the coding folder, not 4.
- Face matching is in 4 apps, as reported. The details differ from the report:
  - `framith_presence`: own engine (YuNet and SFace) with a head-turn liveness check. Confirmed.
  - `framith_schools` and customer app S: both use `face_recognition`. The setup file is a near copy. App S has since added its own match, reference photo and liveness files.
  - The liveness file in app S says it was lifted from Presence and moved to the other library. It is a rebuild by adaptation.
  - `framith_kyc`: calls a provider's face match and liveness services. A different purpose. Confirmed.
- Presence needs `hrms`, `framith_depot` and `framith_tonaldepth`. An app that wants only face matching must take all of them. This is why small features get copied.

### 2.5 How much of an app can be reused

| App | Server lines | Reuse candidates, picked by hand | Share |
|---|---|---|---|
| `framith_supplychain` | 11,000 | Job runner, adapter base, presets, indexes, install, settings | 13% |
| `framith_distribution` | 11,384 | Job runner, CORS, cache, roles, presets, settings, transitions | 8% |
| `framith_quartermaster` | 10,048 | File upload with matching, batched writes, small helpers | 23% |

- **Method.** I counted non-blank, non-comment Python lines without tests and patches. I listed files that look generic from their names, and read the header and function list of most of them.
- **Cross-check.** A file-name rule over ten apps gave 2% to 28%, median about 16%.
- **Error.** The `framith_quartermaster` figure falls to about 2% if its two price files prove too specific. Treat 10% to 15% as a planning figure and 25% as a ceiling.
- **Not counted.** Screens (`framith_tonaldepth` covers these), and the large part that Frappe, ERPNext and HRMS already give.
- **Tests.** Test code is about as long as server code in these apps. A shared block saves its tests too.

### 2.6 What already works here

- `framith_tonaldepth` is a required app of 16 of our apps. `framith_bridge` is a required app of 8.
- One shared, versioned app is therefore a proven pattern here, for screens and for ERPNext access. Server building blocks have no such home.

## 3. What others do

| Approach | What the source says | Lesson for us |
|---|---|---|
| **Software catalogue** (Backstage) | New software can lack entries and [ownership data can drift](https://backstage.io/docs/golden-path/adoption/full-catalog). It suggests creating entries automatically. It also warns against a 100% coverage target | Generate entries. Do not chase full coverage |
| **Catalogue detail** | Entries are [components, APIs, resources and systems](https://backstage.io/docs/features/software-catalog/system-model), not single functions | Function-level entries by hand go beyond normal practice |
| **App templates** | Backstage templates [load skeletons, fill in values and publish](https://backstage.io/docs/features/software-templates/). Copier can [update existing projects](https://copier.readthedocs.io/en/stable/updating/), but leaves conflicts to resolve | Keep the template thin. Put logic in a shared app |
| **Copy-in registry** (shadcn) | You [own and edit the copied source](https://ui.shadcn.com/docs). Agents can [search and install](https://ui.shadcn.com/docs/registry/mcp) items. I found no merge path for edited copies | Fast start, but every fix must be repeated |
| **Feature-to-test links** | Links helped: 71 people worked [about 24% faster with 50% more correct results](https://dl.gi.de/items/690677a5-bbad-45af-8843-2380ea5ee92f/full). Upkeep is the hard part: in one company, rebuilding lost links was [in most cases not possible](https://arxiv.org/pdf/2206.04462v1.pdf) | Useful only when a tool keeps the links |
| **Running fewer tests** | Meta runs [about a third of dependent tests and catches over 99.9% of regressions](https://engineering.fb.com/2018/11/21/developer-tools/predictive-test-selection/). Every change still gets the full run before deployment | Skip repeats while building. Keep the final gate |
| **Reusing a test result** | Bazel ties a result to [inputs, command and environment](https://bazel.build/remote/caching). It can be wrong when a tool outside the workspace changes. testmon [does not track data files or network services](https://testmon.org/local/) | "Proved" must name its inputs. A date alone proves nothing |
| **Shared-library cost** | A reusable part costs more to write; one course text uses [1.5 times as its example](https://people.cs.pitt.edu/~chang/163/c23/11.htm). Forced shared versions [tie services together](https://www.innoq.com/en/blog/the-perils-of-shared-code/). A [wrong abstraction](https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction) can cost more than a copy | Share plumbing. Leave business rules in each app |

### 3.1 AI coding agents

- **They rebuild.** In one study, new functions in AI pull requests were [about 1.9 times as similar to existing code](https://arxiv.org/html/2601.21276v1) as those in human ones. The redundancy test used one Python project.
- **Passing tests hide it.** In [RepoReuse](https://arxiv.org/html/2609.35357v1), task chains with a rebuilt function rose from 14% to 51% over five turns. Pass rates barely moved.
- **Finding code is not enough.** In the same study, agents read at least 98.9% of their own earlier functions and still rebuilt some. Short interface notes that asked for reuse raised reuse of the agent's own code from 30% to 68%. Full source code gave no gain.
- **But notes can replace looking.** With those notes, reuse of the existing repository code fell from 59% to 51%. The paper is an early version with five libraries.
- **Always-loaded overviews do not help.** Context files gave [no general gain in success and raised cost by over 20%](https://arxiv.org/html/2602.11988). Overviews did not help agents reach the right file sooner.
- **Search on demand is the normal design.** Anthropic describes [light references loaded when needed](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents), with some data given up front. Our logs show that optional search is mostly skipped.

**Conclusion:** give the session a few exact function signatures at planning time, then check the result.

### 3.2 Frappe's own ways to share

| Way | Use it for | Limit |
|---|---|---|
| `required_apps` | A shared app that installs first. The bench source (`frappe/installer.py`, v16.67.1) installs required apps in turn | `install_app` makes no version check |
| Plain Python import from a shared app | Functions such as a job runner | All apps on a bench use one version |
| [`doc_events` and other hooks](https://docs.frappe.io/framework/user/en/python-api/hooks) | Adding behaviour without changing the other app | For overrides, the last app wins |
| `extend_doctype_class` (v16 and later) | Several apps extending one DocType | Not for v15 sites |
| Own hook names, such as `supplychain_adapters` | Plug-in points | Needs a written contract |
| `bench new-app` | An empty skeleton | No business parts |

I found no official Frappe catalogue of reusable parts smaller than an app.

## 4. Options

Scores are my judgement: 1 is poor, 5 is good. For upkeep and tokens, 5 means low cost.

| Option | Reuse | Upkeep | Tokens | Accuracy | First value | Total |
|---|---|---|---|---|---|---|
| A. Feature map, written and maintained by sessions | 2 | 1 | 3 | 2 | 4 | 12 |
| B. Extend catalogue, index and dupcheck | 3 | 4 | 4 | 3 | 4 | 18 |
| C. Copy-in registry with a record of each copy | 3 | 2 | 4 | 3 | 4 | 16 |
| **D. Shared blocks app, thin template, generated list, reuse check** | 5 | 3 | 4 | 5 | 3 | **20** |

- **A** finds code but does not make it usable. An entry for face matching in Presence still brings HRMS with it. The entries also go stale.
- **B** is cheap and exposes repeats. It leaves each app with its own copy. D uses a small part of it.
- **C** is close to a rule recorded in `framith_marshall/LIFTED.md` (2026-11-26): "Copy, never import", except for running services. That file has 44 ledger rows. It keeps apps independent, but fixes do not travel.
- **D** has one tested copy of each block. Its cost is discipline: a stable interface and a wide effect when a block breaks.

D leads B by 2 points, so the scores alone do not decide it. The pilot does.

### 4.1 The ideas so far

| Idea | Verdict |
|---|---|
| Do not build and prove twice | Keep, with a limit: the block is proved once; each app still tests its own use of it |
| One map per framework, not per app | Keep. One generated list for Frappe |
| No "owning app" field | Agree. The import path already shows the home |
| Cover small features | Keep. This is the strongest reason for blocks over an app catalogue |
| "Where it is" line | Keep, generated |
| Two levels: blocks and features | Start with blocks only. Keep features in the app catalogue |
| Proof as tests, commit and date, which goes stale | Keep, but written by the test run and never by a session |
| "Also in" links across frameworks | Not now. Add when a second framework has blocks |
| Search on demand | Not enough alone. Put the matches in the plan and brief |
| Frappe pilot first | Agree |

## 5. "Apps in minutes": an honest test

| Part of the work | Minutes? | Why |
|---|---|---|
| Skeleton, roles, settings, install, access frame, list and form screens | Yes, with a template and blocks | Repeated and testable |
| CSV import, scheduled batch job, outgoing queue, notifications | Yes, once each is a block | Setup only |
| A small app: 3 to 5 record types, simple approvals, standard reports | First working version, likely | Mostly standard Frappe |
| Your approval of scope and wireframe | No | It waits for a person |
| Pricing, commission, stock, payroll or tax rules | No | This is the app. It needs decisions and its own tests |
| New outside service | No | Accounts, test access and failure cases |
| Moving real data, production release, security review | No | Safety steps must stay |

- **Scale today.** The three sampled apps have commits on 12 to 17 separate days, with 101 to 240 commits each. Removing 15% of that work does not turn days into minutes.
- **Tests.** The logs show about 5,000 foreground Frappe test commands, with about 83 hours of combined waiting. Some ran side by side. About 60 of those hours were narrow runs. The logs do not show how much was repeat proof.
- **"Everything is tested" has a limit.** Two tested blocks can fail together. Permissions, install order, and shared hooks need a test in each app.

**Must exist first:** the shared app, 8 to 12 proven blocks, a thin template, a generated list and the reuse check.

## 6. Recommendation: option D

### 6.1 The parts

1. **Shared app** (working name `framith_blocks`). It imports only Frappe. No ERPNext, no screens, no customer rules.
   - Each block has a small public interface, its tests and a switch or setting where needed.
   - A block that needs a heavy library, such as face matching, must not load it for apps that do not use it.
2. **Generated list.** A script reads the public functions and their descriptions. Each block gets one line: signature, purpose, path, proof. At 40 tokens a line, 30 blocks are about 1,200 tokens.
3. **Reuse check at two points.**
   - *Before:* the plan step already asks "exists, extend or new". A script fills in the matching lines and copies them into the brief.
   - *After:* a report lists new functions that look like a block. It reports only, as decided on 2026-12-15.
4. **Planned blocks are visible.** An open program lists the blocks it will build. The two job runners appeared one day apart, so a list of finished code could have missed them.
5. **Thin template.** A new app starts with the required apps, roles, settings, an access test and an install test.

### 6.2 What "proved" means

The test run writes this record. No session edits it.

| Field | Goes stale when |
|---|---|
| Hash of the block's files and tests | Any of them changes |
| Hash of the blocks it uses | One of them changes |
| Frappe version and Python packages | Either changes |
| Settings definition | A setting is added, removed or gets a new default |
| Result, commit, date | Never alone; they only describe the run |

- A valid record means: do not rerun the block's own tests while you build another app.
- It does not remove the app's own tests, or the full gate before a push.
- Blocks for money, permissions or personal data always run at the full gate.

### 6.3 When something becomes a block

- Two apps need it now, or two copies exist.
- It can be described without a customer or business term.
- It has few settings. If callers need many switches, leave the copies apart.

### 6.4 Phases

| Phase | Work | Done when |
|---|---|---|
| 0. Approve | Decide the shared app, its licence, and whether "copy, never import" still applies | You say yes |
| 1. Pilot | Three blocks: batch job runner, install helpers, phone clean-up. The list script and the check before planning | Tests pass on a fresh local site |
| 2. Test app | Build one small app twice from the same page of requirements: once the current way, once with blocks | Results in section 6.5 are recorded |
| 3. Decide | Continue, change or stop | You choose |
| 4. Grow | Add blocks when a real app needs them: safe logging, outgoing queue, webhook check, CSV import. Add the template and the report after build | 8 to 12 blocks, each used by 2 apps |
| 5. Other frameworks | Try Medusa, where shared plugins already exist | A second framework shows repeats |

- Do not move existing apps during the pilot. Move one only when it is being changed anyway.
- The phone block needs your ruling on the rule for numbers with no country code.
- Face matching is not in this plan. It needs its own approval because face data is sensitive.

### 6.5 Measures

| Measure | Now | Pilot target | Stop if |
|---|---|---|---|
| Sessions that edit app code and saw the reuse lines | 12% touched the index | 90% | Under 60% |
| Offered blocks that were used, not rebuilt | Unknown | 80% | Under 50% |
| Test app: time to a passing first version | Measure in phase 2 | 30% less than the current way | No clear saving |
| Test app: tokens | Measure in phase 2 | 20% less | More than now |
| Upkeep: hand edits to the list | Not applicable | 0 | Any regular hand edit |
| Faults that reach a second app through a block | Not applicable | 0 | Any on money or access |

The targets are proposals. One test app gives a signal, not proof.

### 6.6 Cost

- **Pilot size (estimate):** three blocks and two scripts, about 1,000 to 1,500 lines with tests, plus two builds of a small app.
- **Time:** writing that much code takes me minutes. Test runs and your approvals take most of the time. A narrow Frappe test command averaged 51 seconds in the logs.
- **Upkeep:** each block change must also run the tests of the apps that use it.
- **Money:** no new service or licence fee.

### 6.7 Risks

| Risk | Answer |
|---|---|
| One bad block breaks many apps | Small interface, tests in the using apps, one release at a time |
| All apps on a bench share one version | Add, do not change. Keep an old function until no app uses it |
| Blocks collect special cases | Apply section 6.3. Split or return the code to the app |
| Sessions still rebuild | Put lines in the brief, then report after the build |
| Licence | Import only Frappe. The closed-source plan for our apps is still unsigned, so choose the licence before phase 1 |
| Shared DocTypes, such as a job log, are hard to rename later | Agree names and fields in phase 0 |
| The pilot helps only small apps | Phase 2 measures this before more is built |

## 7. Limits of this research

- I read code and logs only. I ran no test, bench command or site.
- Name searches find similar names, not equal behaviour. Only the items marked "Read" were compared.
- Not every source was read in full. The traceability experiment, the InnoQ article and the "wrong abstraction" post were read as search extracts.
- I found no measured study of reuse between Frappe apps, and no study of a feature map given to AI agents.
- The scores in section 4 and the targets in section 6.5 are judgement.
