# Where each kit instruction goes
For the owner's review, 2026-12-15. This is a sorting only: no rule, hook or setting has changed.

- **Home**: the place number below. The first place that fits wins. "+22 short" means one short line also stays global.
- **Text**: stays, shrinks or goes. "Goes" means no session loads it as a rule any more.
- **Build**: the home does not enforce it yet. The text stays until it does.
- **Proof**: a safety rule. Its text stays until a test proves the block and the current kit is installed on every Mac. This Mac runs 1.6.6, so no proof is complete today.

Places: 1 delete · 2 built-in feature · 3 permission deny/ask · 4 hook · 5 gate, test or linter · 6 git hook · 7 config file · 8 script message · 9 agent file · 10 template · 11 user-only command · 12 pattern · 13 path rule · 14 subfolder CLAUDE.md · 15 project CLAUDE.md · 16 stack skill · 17 skill reference file · 18 repo docs · 19 STATUS.md · 20 coding root CLAUDE.md · 21 Claude app instructions · 22 global rule

## A. Global rules (20)
| Rule | What it says | Home | Text | Reason |
|---|---|---|---|---|
| E17 | Session start | 4, +22 short | shrinks | Build: the hook prints STATUS.md and the skill to load. Global keeps only "the repo's workflow wins, except over safety rules". |
| E33 | Run commands yourself | 22 | stays | Nothing can check it, and you asked for it often. One line. |
| E34 | Which browser | 22 | shrinks | Built-in is already the app's default. Keep "Chrome for a password sign-in". |
| E01 | Reuse, one owner, no new dependency | 4 + 5, +22 short | shrinks | The guard asks for a new dependency. `dupcheck` finds duplicates, but nothing runs it by itself. Keep "check what exists; one owner". |
| E03 | Placement, generic first | 22 | shrinks | Judgement. The guard asks for a new app. Customer details are already in F03 and M05. |
| E04 | Size, restate, approvals | 22 | shrinks | The main approval rule; nothing can check it. Cut the wording, keep each approval. |
| E14 | Screen approvals | 22, inside E04 | shrinks | A path rule loads when a file is read, which is too late for a new screen. The flow and review details go to the pack template (10). |
| E25 | TonalDepth only | 5 + 13 | shrinks | Build: a check for raw colours and `<select>`. A path rule on UI files holds the short text. `consumers:check` in tonaldepth already finds old versions and copies. |
| E07 | Push, merge, publish | 3 + 4, 22 for the yes | shrinks | Proof: force-push is blocked and tested. A plain push, `gh pr merge` and a branch delete get no check, so "needs your yes" must stay global. |
| E32 | Main branch, consolidate, others' work | 11, +22 short | shrinks | Consolidate becomes user-only. Keep "touch only your own files; no stash, reset or branch switch in a shared checkout": the guard does not stop a plain stash or switch. |
| E08 | Deploy and production data | 4, +22 short | shrinks | Proof: the deploy gate is tested. Keep "ask before a production data change". |
| E28 | Backup, protected sites, database copies | 4, +22 short | shrinks | Proof: migrate and protected sites are tested. A local `mysqldump` gets no check, so "ask before copying a database" stays. |
| E10 | Secrets | 3 + 4, +22 short | shrinks | Proof: reads are blocked and tested. Keep "secrets come from environment variables, never into git, images, logs or shared files". |
| E35 | Standard test password | 10 | goes | Belongs in the project template and seed config. Every session loads it now, and few need it. Keep "never on real data" beside it. |
| E09 | Never edit vendored code | 3 + 4 + 7, +22 short | shrinks | Proof: Edit and Write are blocked. A shell edit (`sed -i`) is not. `.claude/vendored.txt` lists our forks. |
| E06 | Tests and "done" | 22 | shrinks | Keep what "done" means. Recording lessons moves to the tidy command (11). |
| E26 | Empty desktop for screen tests | 4 | goes | Build: the hook shows it when a screen-control tool is first used. The side chat suggested a brief template, but that misses sessions that have no brief. |
| E22 | Save tokens | 1 | goes | Each stack skill already says "grep the index". Orchestrate already says "no pasted code". The rest is normal Claude behaviour. |
| C02 | Writing style | 2 + 22 | shrinks | Your Concise output style covers "answer first" and "no narration". Keep bullets, Telling/Asking and the 8-line report. |
| E20 | Hooks, Route and Floor | 8 + 16 | goes | Route-guard's message already names the missing line. Floor is in enterprise-core and orchestrate. Build: add "do not work around this; tell the user" to each block message. |

## B. Frappe (24)
| Rule | What it says | Home | Text | Reason |
|---|---|---|---|---|
| F01 | `framith_` names | 16 | stays | Needed for any new app. |
| F03 | Customer app contents | 16 | stays | Judgement. |
| F19 | One settings DocType | 16 | stays | Judgement. |
| F05 | Owners of masters | 16 | stays | The list prevents duplicate masters. |
| F06 | No stored computed values | 16 | stays | Judgement. |
| F07 | Extend before create | 16 | stays | Judgement. |
| F09 | Own or vendored list | 10 + 7 | goes | The project template already has this section, and the guard reads the list. |
| F10 | Site-only changes | 12 | shrinks | The pattern has the steps. Keep "package before production". |
| F11 | Suggest an app, move with a yes | 12 | goes | The same pattern says this. |
| F12 | Older apps without the prefix | 17 | stays | Rare, already read on demand. |
| F13 | Filtered fixtures | 5 | shrinks | Build: a small check can find an unfiltered fixture. |
| F14 | Idempotent patches | 16 | stays | Judgement. |
| F15 | Queries | 16 | stays | A linter could catch joined SQL, but that is a new dependency. |
| F16 | Permissions in methods | 16 | stays | Safety rule with no check. |
| F17 | No hand-written ledger entries | 16 | stays | Safety rule with no check. |
| F20 | Distributable apps | 17 | stays | Rare, already read on demand. |
| F21 | Tests per DocType | 16 | shrinks | Joins the skill's Gate section. |
| F22 | Migrate only dev sites | 4 | goes | Proof: the guard blocks other sites, and it is tested. |
| F23 | Build only the changed app | 16 | goes | The Gate section already has the command. |
| F24 | Drift check before release | 10 | goes | The project template already says it. Put "weekly on live sites" there too. |
| F25 | Generic app stays on its branch | 17 | shrinks | Conflicts with E32 (main). Needs one clear line. |
| F26 | Reuse one dev site | 16 | shrinks | Conflicts with P04. Add "a program has its own site". |
| F27 | Read current docs first | 16 + 8 | shrinks | Build: the script's output can say "read only these pages; name them in the plan". |
| F28 | No hand-made connection | 16 | stays | Protects site data; no check. |

## C. Medusa, Next.js, Rust, other (16)
| Rule | What it says | Home | Text | Reason |
|---|---|---|---|---|
| M01 | `mithusa-` names | 16 | stays | Needed for any new plugin. |
| M03 | Detect the version | 1 | goes | Step 1 of the skill says it. Add "rules are for v2" there. |
| M04 | Where to look first | 16 | shrinks | Steps 3 and 4 overlap it. Make it one step. |
| M05 | Placement order | 16 | stays | Judgement. |
| M06 | Extend core | 16 | stays | Judgement. |
| M08 | Workflows, thin routes | 16 | stays | Judgement. |
| M09 | Models and migrations | 16 | stays | Judgement. |
| M10 | No `any`; verify webhooks | 5 + 16 | shrinks | TypeScript settings and lint catch `any`. The webhook part stays. |
| M11 | Publishing plugins | 17 | stays | Rare, already read on demand. |
| N03 | Lint, types, checks before a PR | 5 | goes | This is the project's gate. First confirm each site's gate runs all of it. |
| N04 | Keep URLs | 16 | stays | No check for URLs. |
| R01 | Core crates stay clean | 16 | stays | A per-project test could replace it later. |
| R02 | No unwrap or todo | 5 + 7 | goes | Build: clippy has both checks; set them in the workspace file. |
| R04 | Four build jobs | 7 | goes | Build: one line in the Cargo config. The gate and worker scripts already set it. |
| R05 | Thin Tauri commands, commit types | 16 | shrinks | Build: a gate step can find stale types. |
| O01 | Find the gate, read the docs | 16 | shrinks | Steps 1 and 2 of the skill say the same. Keep one. |

## D. Business software (12)
| Rule | What it says | Home | Text | Reason |
|---|---|---|---|---|
| B01 | Tenant from the session | 16 | stays | Safety rule with no check. |
| B02 | Server-side permissions | 16 | stays | Safety rule with no check. |
| B03 | No floats for money | 16 | stays | Safety rule with no check. |
| B04 | Never edit posted documents | 16 | stays | Safety rule with no check. |
| B05 | Outbox in one transaction | 16 | stays | Judgement. |
| B06 | Idempotency keys | 16 | stays | Judgement. |
| B07 | Version offline sync | 16 | stays | Judgement. |
| B08 | Safe migrations | 16 | stays | Add "ask before you copy production data" (E28). |
| B09 | Mask personal data in logs | 16 | stays | Takes in B13. |
| B10 | No query in a loop | 16 | stays | Judgement. |
| B12 | One owner for Indian tax | 16 | stays | Judgement. |
| B13 | Mask by field | 16 | goes | Becomes part of B09. |

## E. Creative and voice (8)
| Rule | What it says | Home | Text | Reason |
|---|---|---|---|---|
| E36 | MiniMax for creative work | 16 | shrinks | Steps 1 to 3 of the skill repeat most of it. |
| V01 | The house voice | 7 + 16 | shrinks | Voice ids belong in the voice config. Keep "Rani". |
| V02 | Voice only in VoiceStudio | 3 + 16 | shrinks | Build: deny the three MiniMax speech tools. |
| V03 | Where masters go | 17 | stays | Needed only while rendering. |
| V05 | Render through batch.py | 16 | shrinks | The script's lock handles "one at a time". |
| V06 | English and Hinglish pace | 17 | stays | Needed only while rendering. |
| V07 | No tags, first good take | 17 | stays | Needed only while rendering. |
| V08 | Misreads, verify, sample | 17 | stays | Needed only while rendering. |

## F. Parallel work (15)
| Rule | What it says | Home | Text | Reason |
|---|---|---|---|---|
| P01 | Heavy slots | 8 + 16 | shrinks | `gate.mjs` takes a slot itself. Keep one line for direct full test runs. |
| P02 | Own build folder | 8 | shrinks | `worker.mjs` sets it. Keep "delete build output after the merge". |
| P03 | Disk floor | 8 | goes | `worker.mjs` refuses and says why. `health.mjs` covers visible sessions. |
| P04 | Own test site | 8 + 16 | shrinks | `programs.mjs` refuses a shared site. Keep the private copy for release gates. |
| P05 | One session per unit | 8 + 16 | shrinks | `worker.mjs` refuses a second run. Keep "count deleted files before a merge". |
| P06 | Stop only your own processes | 4 | shrinks | Build: the guard asks on `pkill` and `killall`. It does not today. |
| P07 | Director and coordinators | 16 | stays | Judgement. |
| P08 | One owner per shared resource | 8 + 16 | shrinks | The script refuses a second claim. |
| P09 | Merge one at a time | 16 | stays | Takes in the repeats from sections 5 and 6. |
| P10 | Commit early, gate in front | 9 | goes | `worker.md` says it. The script starts workers lean. |
| P11 | Estimate rebuilds at three times | 16 | stays | Judgement. |
| P12 | Machine health | 8 | shrinks | Build: `health.mjs` prints the stop order. Keep "run it before a start". |
| P13 | Two fix rounds | 16 | stays | Judgement. |
| P14 | Check claims before a brief | 10 | goes | Becomes a check line in the brief template. |
| P15 | Message rhythm | 16 | stays | Judgement. |

## G. Rules without an id
| Rule | Source | Home | Text | Reason |
|---|---|---|---|---|
| U01 | orchestrate intro: plan only, never write feature code | 16 | stays | Defines the role. |
| U02 | orchestrate 1: list of program files | 16 | stays | Needed to resume. |
| U03 | orchestrate 1: read small files, start fresh | 16 | stays | Saves tokens. |
| U04 | orchestrate 1: use the repo's own workflow | 1 | goes | Repeats E17. |
| U05 | orchestrate 2: sizes and restate | 1 | goes | Repeats E04. |
| U06 | orchestrate 2: L approval only in review.mjs | 8 + 16 | stays | Approval rule. Remove the copy in gates.md. |
| U07 | orchestrate 3: large specs | 17 | stays | Rare; read on demand. |
| U08 | orchestrate 4: waves with separate files | 16 | stays | Core of the plan. |
| U09 | orchestrate 4: what a brief holds | 10 | goes | The brief template has the fields. |
| U10 | orchestrate 4: route command | 8 + 16 | shrinks | Route-guard's message gives the command. |
| U11 | orchestrate 4: no start before "Start wave N?" | 16 | stays | Approval rule. |
| U12 | orchestrate 4: units owned by a person | 8 | shrinks | `worker.mjs` refuses them. |
| U13 | orchestrate 4a: sprint goal and retro | 10 | shrinks | The tracker template has the fields. |
| U14 | orchestrate 5: visible or headless | 16 | shrinks | Keep the choice, cut the prose. |
| U15 | orchestrate 5: start visible sessions | 16 | shrinks | Largest paragraph. Route-guard covers half of it. |
| U16 | orchestrate 5: headless command | 8 | shrinks | Keep the command; the script does the rest. |
| U17 | orchestrate 5: make the worktree first | 10 | goes | Belongs in the brief template. |
| U18 | orchestrate 5: integrate unit owns seams | 16 | stays | Judgement. |
| U19 | orchestrate 5: screenshots before a UI merge | 16 | shrinks | Points to E14. |
| U20 | orchestrate 5: no session cap | 1 | goes | Repeats P01, P02, P03 and P12. |
| U21 | orchestrate 5: temp folder and ports per unit | 10 | goes | Belongs in the brief template. |
| U22 | orchestrate 5: visible checker for high floors | 16 | stays | Judgement. |
| U23 | orchestrate 5: workers never talk to the user | 9 | shrinks | `worker.md` says it. Keep the questions file name. |
| U24 | orchestrate 5: pause at 150% tokens | 8 | shrinks | `worker.mjs` does it and prints the question. |
| U25 | orchestrate 5: pass questions on one at a time | 16 | shrinks | The first half repeats E04. |
| U26 | orchestrate 5: retry, raise or park | 8 | shrinks | `worker.mjs` does it. Keep one line for visible sessions. |
| U27 | orchestrate 5a: the director | 17 | shrinks | Only for two or more programs. Read on demand, with P07, P08 and P15. |
| U28 | orchestrate 6: checker on each merge | 16 | stays | Takes in the tracker update. |
| U29 | orchestrate 6: who tests on a shared site | 16 | shrinks | Keep "only the orchestrator". The rest repeats P01 and P09. |
| U30 | orchestrate 6: ship | 16 | shrinks | Keep the order and your yes. Repeats E07 and E08. |
| U31 | orchestrate 6: record lessons | 1 | goes | Said in four places. Moves to the tidy command. |
| U32 | orchestrate 6: cleanup asks once per wave | 9 + 16 | shrinks | `cleanup.md` has the steps. Keep the question. |
| U33 | orchestrate 6: run consolidate at the end | 11 | shrinks | Changes to "suggest that the user runs it". |
| U34 | orchestrate 7: final report | 1 | goes | Repeats C02. |
| U35 | gates: one page, Mermaid, templates | 10 | goes | The templates show it. |
| U36 | gates G0: reuse check | 17 | stays | Read only for size L. |
| U37 | gates G1: architecture pack | 10 | shrinks | The pack template has the sections. |
| U38 | gates G2: wireframes and flow | 10 + 17 | shrinks | Takes in E14's flow list. Today it always runs the UI review, which conflicts with E14. |
| U39 | gates G2: wireframe checks | 17 | stays | I did not find a kit script that runs these checks. |
| U40 | gates G3: build plan | 17 | shrinks | Repeats U08 and U09. |
| U41 | gates: approval order | 8 | goes | `review.mjs` refuses the wrong order. |
| U42 | gates: TOGAF table | 18 | goes | Explains the method; no session needs it to act. |
| U43 | consolidate: your request is the yes | 11 | stays | Limit it to a request typed in that session (R4). |
| U44 | consolidate 1 to 6: the steps | 11 | stays | Loads only when you run it. |
| U45 | consolidate: the Never list | 1 | shrinks | Repeats E07, E09 and E28. Keep "never touch another project". |
| U46 | consolidate: report | 11 | stays | Loads only when you run it. |
| U47 | architect agent | 9 | stays | Loads only in that agent. |
| U48 | checker agent: items 1 to 7 | 9 | stays | Keep for approved scope and placement. `/code-review` finds bugs. |
| U49 | checker agent: lessons | 11 | shrinks | Moves to the tidy command. |
| U50 | cleanup agent | 9 | stays | Loads only in that agent. |
| U51 | indexer agent | 9 | stays | Loads only in that agent. |
| U52 | light agent | 9 | stays | Loads only in that agent. |
| U53 | worker agent | 9 | stays | The right home for P06, P10 and U23. |
| U54 | brief template: four hard rules | 10 | stays | "Never delete data" is written only here. |
| U55 | project templates: handoff section | 19 | goes | STATUS.md replaces it. |
| U56 | HANDOFF.md template | 19 | goes | Becomes the STATUS.md template. |
| U57 | project templates: gate, apps, hard rules | 15 | stays | Project facts. |
| U58 | pack, tracker, approvals, wireframe templates | 10 | stays | Loaded only when used. |
| U59 | frappe skill: before building | 16 | shrinks | Repeats F05, F27 and E01. It also says a pre-commit hook runs `dupcheck`; the kit installs no such hook. |
| U60 | frappe skill: placement and site changes | 12 | shrinks | Keep the pointer to the pattern. |
| U61 | frappe skill: gate commands | 16 | stays | Takes in F21 and F23. |
| U62 | medusa skill: steps and commands | 16 | stays | Takes in M03. Cut the Offload line. |
| U63 | nextjs skill: steps | 16 | shrinks | Cut the Offload line; that hook tells the session. |
| U64 | rust skill: steps and gate | 16 | stays | Commands. |
| U65 | other-stack skill: steps and gates | 16 | stays | Takes in O01. |
| U66 | enterprise skill: Floor line | 16 | stays | The only place that tells a session when to set Floor. |
| U67 | creative skill: steps and tools | 16 | shrinks | Repeats E36, V01, V02, V03 and V05. |

## H. Proposed rules in plan.md
| Rule | What it says | Home | Text | Reason |
|---|---|---|---|---|
| SS01 | Session start | 4, +22 short | shrinks | See E17. |
| SS02 | Commands, Chrome | 22 | stays | See E33 and E34. |
| SS03 | Route, Floor, hooks | 8 + 16 | goes | See E20. |
| SS04 | Index, fewer reads | 1 | goes | See E22. |
| BP03 | Offer tidy when clutter is found | 11 | goes | You do not want automatic cleanup. `/mithtech:tidy` replaces it. |
| Clutter line | Hook reports clutter | 1 | goes | Same reason, and it costs tokens in every session. |
| Tidy pass | Clean AI instructions | 11 | stays | A user-only skill. A script does the scan. |
| STATUS.md | One status file | 19 + 4 | stays | The hook prints it. A check keeps it to about 30 lines. |
| R1 | A rename covers every app | 12 | stays | A pattern, "rename across apps", together with R6. |
| R2 | Finish dependencies first | 16 | stays | Orchestrate. Limits R5 for that program. |
| R3 | Parts table to TonalDepth | 10 | stays | A section in the plan template for programs with screens. |
| R4 | Your yes, typed in that chat | 22 | stays | Part of E07. No hook checks a plain push or merge. |
| R5 | Parallel by default | 16 | stays | Orchestrate. A single small task does not need it. |
| R6 | Park units before a rename | 12 | stays | In the same pattern as R1. |
| R7 | Side chats start no work | 16 | stays | Orchestrate, with P07. |
| Cut 1 | Worker runs only affected tests | 9 | stays | Changes `worker.md`. Needs a way to pick the tests. |
| Cut 2 | Checker runs the one full suite | 9 | stays | Already in `checker.md`. |
| Cut 3 | Affected tests per merge, full gate per batch | 16 | stays | Part of P09. |
| Cut 4 | Consolidate skips a branch that passed | 11 + 8 | stays | `gate.mjs` keeps only the last pass per checkout, so it must also record passes per commit. |
| Cut 5 | Slow checks at batch and push only | 5 + 7 | stays | The gate file needs a fast and a full form. |

## What this would leave in the global file
- 12 short rules: E17, E33, E34, E01, E03, E04 (with E14), E07 (with R4), E32, one safety rule (E08, E28, E10, E09), E06, C02, and the E25 pointer until its check exists.
- The file has 1,172 words now. My estimate is 400 to 500.
- The safety rule shrinks last, after the proofs.
