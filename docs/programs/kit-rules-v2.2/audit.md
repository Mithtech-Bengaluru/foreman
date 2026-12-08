# Audit: kit/rules.json (79 rules)
- Program: kit-rules-v2.2 | Unit: u1-audit | Requirement: R-17
- Baseline: `kit/rules.json` at `840fa3a` (branch `feat/kit-rules-v2.2`, same as main `5137fa5`, kit 2.1.0).
- Scope: 79 rules in 22 groups. Lessons (FG, …) are out of scope.
- Result: 19 conflict entries (1 blocking, 15 need a fix, 3 need none), 11 duplicates, 60 rules without `why` or `check`, 6 rules changed by R-01 to R-16.
- Status: proposal only. No rule changed. The owner approves each before/after pair by its id.
- Id scheme: `K-nn` conflict, `D-nn` duplicate, `W-<rule>` missing why or check, `X-<rule>` change for R-01 to R-16.
- Check labels: `existing:` names a hook, script or agent that exists now. `new:` names a check to build in wave 1. `judgement:` names who decides.

## Conflicts

### K-00 (blocking): a second 2.2.0 is already on origin/main
- Rules: E04, E14, C02, and the program files of u2-ste, u3-rules, u5-process, w2-integrate.
- Fact: origin/main has commit `522ae39` "kit 2.2.0: Scrum sprints, light TOGAF for M, E14 approvals by size, STE writing".
- Fact: `~/mithtech-kit` (the installed kit) is at `522ae39` and is not ahead of origin. The global CLAUDE.md shows v2.2.0.
- Fact: `feat/kit-rules-v2.2` starts from `5137fa5` and does not contain `522ae39`.
- Effect: `522ae39` adds `kit/scripts/ste.mjs`, owned here by u2-ste. The merge will conflict.
- Effect: `522ae39` sets VERSION 2.2.0. R-18 ships 2.2.0 again with different text.
- Effect: `522ae39` E14 recommends "screenshots only" for S. R-04 recommends "wireframe + flow" for S.
- Effect: `522ae39` E14 keeps the UI review as an L approval. R-02 makes it an automated check.
- Fix: rebase `feat/kit-rules-v2.2` on origin/main before wave 1.
- Fix: treat the `522ae39` texts as the new "before" for E04, E14 and C02. Section X shows both.
- Fix: give u2-ste the existing `ste.mjs` as its base, or ship this program as 2.3.0.
- Open point: Q1 in questions.md.

### K-01: E04 S versus E14 for a screen change
- E04: "S (bug fix, one field, recipe match): one-line reuse check, then build."
- E14: "For an S task, ask the user first: all three approvals (Recommended) … Default to all three."
- Effect: an S task with a screen change waits on three approvals. S is no longer small.
- Fix: X-E04 and X-E14. S with a screen asks one question (R-04).

### K-02: E04 M versus E14 for a screen change
- E04: M gets "one approval for a mini pack (… wireframe and flow if a page changes …)".
- E14: "Every task that adds or changes a screen needs three approvals in order."
- Effect: an M task gets one approval by E04 and three by E14.
- Fix: X-E04 and X-E14. The mini pack holds wireframe and flow; one approval covers both (R-01, R-05).

### K-03: E14 asks for a UI review with screenshots before the build
- E14: "a UI review … with screenshots. Build only after all three."
- Effect: screenshots of a screen exist only after the build. The order cannot be met.
- Effect: sessions build first, then ask. The approval becomes a formality.
- Fix: X-E14. Make the UI review an automated check after the build (R-02, R-03).

### K-04: E14 versus gates.md G2 and review.mjs for L
- E14: three approvals in order.
- gates.md: one G2 file holds wireframe, flow and UI review; review.mjs approves G2 once.
- Effect: L has one G2 click; E14 asks for three. Sessions do not know which to follow.
- Fix: X-E14 and X-GATES. G1 and G2 get one approval per module; G3 stays separate (R-06).

### K-05: E17 lets the repo workflow override safety rules
- E17: "The repo's own workflow wins over the kit's."
- E07, E08, E09, E10, E28: safety rules with hooks.
- Effect: a repo CLAUDE.md that says "push freely" seems to win over E07.
- Fix: E17 before: "The repo's own workflow wins over the kit's."
- Fix: E17 after: "Follow the repo's own workflow before the kit's. Safety rules E07 to E10, E28 and the hooks always apply."

### K-06: E32 main branch versus F25 feature branch
- E32: "Work on the repo's main branch."
- F25: "Keep a generic app on a feature branch until every requirement ID … is built and tested."
- Effect: a Frappe session on a generic app has two branch rules.
- Fix: E32 before: "Work on the repo's main branch. Parallel work may use worktrees and branches."
- Fix: E32 after: "Work on the repo's main branch. Use worktrees and branches for parallel work and for F25."

### K-07: E07 push to main versus PR body
- E07: "Run the gate before every push to main and put the result in the PR body."
- Effect: a direct push to main has no PR. The second instruction has no target.
- Fix: E07 before: "Run the gate before every push to main and put the result in the PR body; `git ship` does both for a feature branch."
- Fix: E07 after: "Run the gate before every push to main. Put the gate result in the PR body or the commit message. `git ship` does both."

### K-08: E07 push needs a yes versus E08 deploy without asking
- E07: "Never push, merge, publish … without the user's yes."
- E08: "Deploy without asking only when the project's SSH key is in the project folder and the gate has a fresh pass."
- Effect: a deploy that pushes (push-to-deploy, image push) needs a yes by E07 and none by E08.
- Fix: E08 after: add "A deploy that needs a git push still needs the user's yes (E07)."
- Open point: Q2 in questions.md (the owner may want E08 to win).

### K-09: F26 one dev site versus P04 one test site per program
- F26: "Reuse one demo or dev site. Create a new site only when the work conflicts with what is on it."
- P04: "Give each program its own test site."
- Effect: a Frappe program session has two site rules.
- Fix: F26 after: "Reuse one demo or dev site. Create a new site only on a conflict or for a program (P04)."

### K-10: B08 and P04 copy data versus E28 ask first
- B08: "Rehearse it on a copy of production data."
- P04: "Run release gates on a fresh private copy."
- E28: "Never copy, drop or restore a database without asking."
- Effect: B08 and P04 tell the session to copy; E28 tells it to ask. The order is not clear.
- Fix: B08 after: "Rehearse it on a copy of production data that the user approved (E28)."
- Fix: P04 after: "Run release gates on a fresh private copy of the test site." The copy of a test site needs no yes.
- Open point: Q3 in questions.md (does a test-site copy need a yes?).

### K-11: F10 package site changes versus F11 move nothing without approval
- F10: "Before production, package them in the owning app."
- F11: "Move nothing without approval, and never in bulk."
- Effect: a session does not know if F10 needs approval.
- Fix: F10 after: start with "For site-only changes you made in this task:".
- Fix: F11 after: start with "For site-only changes that existed before the task:".

### K-12: E26 empty desktop versus E34 built-in browser
- E26: "Before a test that drives or captures the screen, move every monitor to an empty desktop."
- E34: "Use the built-in browser by default."
- Effect: a built-in browser screenshot captures a pane, not the screen. E26 seems to apply to it.
- Effect: sessions move desktops for every browser-pane screenshot, or skip E26 for computer use.
- Fix: E26 after: "Before a computer-use or Chrome test, move every monitor to an empty desktop (Mission Control)."
- Fix: E26 after: "Built-in browser and simulator captures need no move."

### K-13: E06 full gate before every push versus P09 full gate after the batch
- E06: "the full gate once before pushing."
- P09: "Merge one unit at a time, then run the full gate once the whole batch is merged."
- Effect: none for pushes. Workers do not push. P09 is a narrower case.
- Fix: none. Record P09 as the parallel case of E06. No text change.

### K-14: E04 "Ask one question at a time" versus E14 "ask the user first"
- E04: one question, 2 to 4 options, recommended first.
- E14 (522ae39): "ask the user which approvals to run. Recommend by size."
- Effect: none if E14 uses the E04 question form. X-E14 cites E04.
- Fix: in X-E14.

### K-15: E14 S default versus R-04
- E14 at baseline: S default is all three approvals.
- E14 at 522ae39: S recommendation is screenshots only.
- R-04: S asks "wireframe + flow / screenshots only" and recommends the first.
- Effect: three different S defaults exist in the baseline, origin and the requirements.
- Fix: X-E14 follows R-04. Open point: Q4 (522ae39 is the owner's newer word, or R-04 is).

### K-16: E17 recipe means S versus R-07 skip a gate
- E17: "A task matching a recipe in `<kit>/patterns/` is size S."
- R-07: skip a gate when the task matches a recipe or the decision is in the decisions file.
- Effect: E17 changes the size; R-07 skips one gate. An L task with a recipe part is unclear.
- Fix: X-E04 adds the R-07 skip. Remove the recipe sentence from E17 (D-01).

### K-17: C02 ten lines versus E04 full item in chat
- C02: "At most 10 lines unless asked for detail or showing an approval item."
- E04: "Show the full item in chat with each approval request."
- Effect: none. C02 has the exception. No text change.

### K-18: E01 "stop and say" versus E33 "run commands yourself"
- E01: "If something exists or extends easily, stop and say what and where."
- E33: "Run commands yourself."
- Effect: none. E01 stops a build, not a command. No text change.

## Duplicates

| Id | Rules | Shared instruction | Keep in | Change in the other |
|---|---|---|---|---|
| D-01 | E17, E04 | A recipe match is size S. | E04 | Remove the sentence from E17. |
| D-02 | E28, F22, B08 | Back up before a migration; never touch a protected site. | E28 | F22 and B08 cite E28 only. They keep their own extra. |
| D-03 | E20, E07, E09, E10, E28 | The guard blocks secrets, vendored code, protected sites, migrations, destructive commands. | Each specific rule | E20 keeps routing, Offload and "never work around a hook". Drop its list. |
| D-04 | B10, F15 | No database query inside a loop. | B10 | F15: "Apply B10: never call get_doc inside a loop." |
| D-05 | B08, F14 | Make every data change safe to run twice. | B08 | F14: "Apply B08: put data changes in patches listed in patches.txt." |
| D-06 | R04, P02 | Cap build jobs. | R04 (the value) | P02: "with capped build jobs (R04)". |
| D-07 | E03, F19 | Hard-code no product choice; make it a setting. | E03 | F19: "Apply E03: keep each app's settings in one Single Settings DocType." |
| D-08 | E01, F07, M06 | Extend before you build. | E01 | F07 and M06 keep their stack lists. Start each with "Apply E01:". |
| D-09 | E06, N03, P10 | Run the gate before you push or end. | E06 | N03 names the JS gate content. P10 keeps "foreground". No text change. |
| D-10 | E25, E14 | Check the screen against TonalDepth. | E25 | X-E14 cites E25 for the UI check. |
| D-11 | E09, M06 | Never edit or fork core. | E09 | M06 keeps "extend core" with the Medusa list. No text change. |

- Intended specialisations, not duplicates: F03 and M05 apply E03; F05 and M04 apply E01; F21 applies E06; F16 applies B02.

## Missing why or check

- Count: 48 rules have no `why`. 60 rules have no `check`. 47 rules have neither.
- Rule: R-17 asks for a why and a check on every rule. A judgement rule names who judges.
- Checker items refer to `kit/agents/checker.md` (1 pack, 2 naming, 3 dupcheck, 4 placement, 5 stack rules, 6 no stubs).

### Global and parallel rules without a check (12)
| Rule | Proposed check |
|---|---|
| W-E17 | existing: session-start hook prints the read-first list. |
| W-E33 | judgement: owner; the end report lists any command handed over. |
| W-E34 | judgement: session; Chrome only for the user's own sign-in. |
| W-E04 | existing: review.mjs (L). new: review.mjs records the M mini-pack approval (R-05). |
| W-E14 | new: UI check script (screenshots, light and dark, mobile) in the gate (R-02). |
| W-E26 | judgement: checker reads GUI-test briefs for the E26 line. |
| W-E22 | judgement: end report compares tokens with the budget (C02). |
| W-C02 | new: ste.mjs at 80 percent in the gate (R-15, R-16). |
| W-P06 | new: guard asks on `pkill`, `killall` and `kill` by name pattern. |
| W-P07 | existing: programs.mjs register. |
| W-P09 | judgement: checker; consolidate skill merges one unit at a time. |
| W-P11 | judgement: orchestrate resume checks brief items against the diff. |

### Frappe (F, 21 without why, 21 without check)
| Rule | Proposed why | Proposed check |
|---|---|---|
| W-F01 | Users see product names; the prefix finds our apps in any bench. | checker item 2 |
| W-F03 | Customer logic in a generic app breaks every other customer. | checker items 2 and 4 |
| W-F19 | One settings DocType gives one place to change a value. | checker item 5 |
| W-F05 | A copied master record drifts from its owner at once. | existing: dupcheck; checker item 3 |
| W-F06 | A stored computed value goes stale and needs its own repair job. | checker item 5 |
| W-F07 | A new DocType for an existing concept doubles every report and link. | existing: dupcheck; checker item 3 |
| W-F09 | The guard and the checker must know which code is ours. | existing: guard reads `.claude/vendored.txt` |
| W-F10 | Site-only changes are lost on a new site and miss review. | existing: driftcheck.mjs |
| W-F11 | A bulk move of old site changes breaks live screens. | judgement: owner approves each move |
| W-F12 | Older apps hold unknown data and hooks; a blind change breaks sites. | judgement: owner approves the plan |
| W-F13 | Blanket fixtures overwrite other apps' fields on install. | checker item 5 |
| W-F14 | A patch that runs twice must not corrupt data. | checker item 5 |
| W-F15 | Raw SQL invites injection; get_doc in a loop is slow. | checker item 5 |
| W-F16 | A whitelisted method without a check exposes every record. | checker item 5 |
| W-F17 | Hand-written ledger rows break balances and audits. | checker item 5 |
| W-F20 | Other benches install our apps; a broken hook blocks them. | checker item 5 |
| W-F21 | A DocType without a test breaks silently on upgrade. | checker item 6 |
| W-F22 | A migrate on a live site cannot be undone. | (exists: guard) |
| W-F23 | A full build takes minutes and blocks other sessions. | judgement: session |
| W-F24 | Drift between code and site shows only in production. | judgement: release checklist |
| W-F25 | A half-built generic app on main reaches every customer. | judgement: checker item 1 |
| W-F26 | (exists) | judgement: session |

### Medusa (M, 9 without why, 9 without check)
| Rule | Proposed why | Proposed check |
|---|---|---|
| W-M01 | Users see product names; the prefix finds our plugins. | checker item 2 |
| W-M03 | v1 and v2 APIs differ; v2 rules break a v1 project. | judgement: session reports the version |
| W-M04 | A second module for an existing domain doubles data. | existing: dupcheck; checker item 3 |
| W-M05 | Code in the wrong layer blocks reuse in other stores. | checker item 4 |
| W-M06 | A fork of core blocks every upgrade. | existing: guard (vendored) |
| W-M08 | Logic in routes has no rollback when a step fails. | checker item 5 |
| W-M09 | Direct table access across modules breaks module isolation. | checker item 5 |
| W-M10 | `any` hides type errors; an unsigned webhook accepts forged calls. | new: `tsc --noEmit` in the project gate; checker item 5 |
| W-M11 | Stores install plugins by version; a bad publish breaks them. | judgement: owner yes before publish (E07) |

### Next.js (N, 2 without why, 2 without check)
| Rule | Proposed why | Proposed check |
|---|---|---|
| W-N03 | A failed lint or type check found after merge costs a second PR. | existing: project gate via git ship |
| W-N04 | A changed URL loses search ranking and breaks links. | new: SEO check in the project gate |

### Rust (R, 4 without why, 4 without check)
| Rule | Proposed why | Proposed check |
|---|---|---|
| W-R01 | Network code in core blocks reuse in offline and mobile apps. | new: `cargo tree` check in the gate |
| W-R02 | An unwrap crashes the app for the user. | new: clippy `unwrap_used` deny in the gate |
| W-R04 | Unlimited build jobs overload the shared machine. | existing: worker.mjs sets CARGO_BUILD_JOBS |
| W-R05 | Logic in commands cannot be tested without the UI. | checker item 4 |

### Other stacks (O, 1 without why, 1 without check)
| Rule | Proposed why | Proposed check |
|---|---|---|
| W-O01 | A project without a gate has no shared meaning of done. | judgement: session proposes a gate |

### Enterprise core (B, 11 without why, 11 without check)
| Rule | Proposed why | Proposed check |
|---|---|---|
| W-B01 | A tenant from the request lets one tenant read another's data. | checker item 5 |
| W-B02 | A UI-only check is bypassed by a direct API call. | checker item 5 |
| W-B03 | Floats round money wrongly; UI math disagrees with the server. | checker item 5 |
| W-B04 | An edited posted document breaks the audit trail. | checker item 5 |
| W-B05 | A document without its outbox row loses the event. | checker item 5 |
| W-B06 | Retried calls without keys post twice. | checker item 5 |
| W-B07 | Unversioned sync corrupts data on two devices. | checker item 6 |
| W-B08 | A migration that breaks the old release blocks a rollback. | existing: guard (backup age) |
| W-B09 | Personal data in logs leaks to anyone with log access. | checker item 5 |
| W-B10 | A query per record makes a list slow at scale. | checker item 5 |
| W-B12 | Tax from two systems gives two different invoice totals. | checker items 4 and 5 |

## Changes for R-01 to R-16

- Rules changed: E04, E14, C02, E17, E06, E22. Other rules need no change for R-01 to R-16.
- Process files (gates.md, templates, review.mjs) are not rules. X-GATES lists their changes for u4 and u5.
- Each pair shows the baseline (`5137fa5`) and, where it differs, the origin text (`522ae39`).

### X-E04 (R-05, R-07, R-08, R-10)
- Before (baseline): "Size every task. S (bug fix, one field, recipe match): one-line reuse check, then build. M (one feature): restate it in at most 7 bullets, then get one approval for a mini pack (placement, data changes, wireframe and flow if a page changes, test plan, token estimate). L (module, app, program): use the orchestrate skill. Build what was approved, nothing else. Show the full item in chat with each approval request, not a path. Ask one question at a time with 2 to 4 options, recommended first, written in the message itself."
- Before (522ae39): as baseline, but M has "light TOGAF (vision and goal, business process, data owners, application placement, technology and risk)" and L "runs waves as Scrum sprints".
- After:
  - "Size every task S, M or L."
  - "S (bug fix, one field, recipe match): do a one-line reuse check, then build. For a screen, follow E14."
  - "M (one feature): restate it in 7 bullets or fewer."
  - "Then get one approval for one mini pack: reuse, placement, data, wireframe, flow, tests, tokens."
  - "Add a 5-line TOGAF-lite block to the mini pack: vision, business, data, application, technology."
  - "L (module, app, program): use the orchestrate skill. Run each wave as a sprint with a sprint goal."
  - "Skip a gate when the task matches a recipe or the decisions file already holds the decision."
  - "Build only what was approved."
  - "Show the full item in chat with each approval request, not a path."
  - "Ask one question at a time. Give 2 to 4 options, recommended first, in the message."
- Why after: "Small work must not wait on process. Large work must not start on a guess. One approval per M task saves clicks."
- Check after: "existing: review.mjs (L). new: review.mjs records the M mini-pack approval."

### X-E14 (R-01, R-02, R-03, R-04)
- Before (baseline): "Every task that adds or changes a screen needs three approvals in order: wireframe, software flow (Mermaid: screens, actions, states, roles, errors, empty, loading), then a UI review against TonalDepth (layout, accessibility, light and dark, mobile) with screenshots. Build only after all three. For an S task, ask the user first: all three approvals (Recommended) or before and after screenshots only. Default to all three. A screen change re-opens only the affected approval."
- Before (522ae39): "Before you change a screen, ask the user which approvals to run. Recommend by size: S, before and after screenshots only; M, wireframe and software flow; L, wireframe, software flow and UI review. …"
- After:
  - "Before you change a screen, get one approval for the wireframe and the flow on one page."
  - "Draw the flow in Mermaid: screens, actions, states, roles, errors, empty, loading."
  - "For an S task, ask first (E04 form): wireframe + flow (Recommended), or screenshots only."
  - "For an M task, put the page in the mini pack. For an L task, put it in G2."
  - "After the build, run the UI check. Show its screenshots: TonalDepth (E25), accessibility, light and dark, mobile."
  - "The UI check is not an approval. With `uiApproval: on`, also get a UI approval."
  - "A screen change re-opens only the affected approval."
- Why after: "A screen built before its flow is agreed gets rebuilt. A review of screenshots needs a built screen."
- Check after: "new: UI check script in the gate (screenshots, light and dark, mobile). review.mjs reads `uiApproval`."
- Note: the setting `uiApproval` lives in the local config, default `off` (R-03). u4-approvals owns it.

### X-C02 (R-14, R-15, R-16)
- Before (baseline): "… Plain active sentences, one idea each, one term per meaning. …"
- Before (522ae39): "… Write rules, skills, briefs and reports in ASD-STE100 style: bullet points, active voice, one instruction per sentence, at most 20 words per sentence, one term per meaning; aim for at least 80 percent compliance. …"
- After: replace the baseline sentence with:
  - "Write rules, briefs, packs and reports in ASD-STE100 style."
  - "Start each bullet with a verb. Use active voice and 20 words or fewer per sentence."
  - "Use one term per meaning."
- Why after: "The owner reads on a phone between other work. STE text is quick to scan and hard to misread."
- Check after: "new: ste.mjs in the gate; kit docs and generated briefs fail below 80 percent."
- Note: 522ae39 says "aim for"; R-16 makes 80 percent a gate fail. Use the R-16 word.

### X-E17 (R-07)
- Before: "… The repo's own workflow wins over the kit's. A task matching a recipe in `<kit>/patterns/` is size S."
- After: "… Follow the repo's own workflow before the kit's. Safety rules E07 to E10, E28 and the hooks always apply."
- Reason: D-01 moves the recipe sentence to E04. K-05 limits the override.

### X-E06 (R-13)
- Before: "… Then update the status and record lessons (`node <kit>/scripts/contribute.mjs lesson ...`; saved locally until the user sends them)."
- After: "… Then update the status and record lessons with contribute.mjs. At sprint end, run the review and the retro (orchestrate)."
- Reason: R-13 ties the sprint retro to contribute.mjs lessons.

### X-E22 (R-14)
- Before: "Write briefs in words, not pasted code."
- After: "Write briefs in STE words (C02), not pasted code."
- Reason: R-14 covers briefs. One cross-reference avoids a second STE rule.

### X-GATES: process files that R-01 to R-16 change (not rules; for u4 and u5)
- gates.md Approval: before "The user approves G1, then G2 (wireframes, flow, UI/UX), then G3".
- gates.md Approval: after "Approve G1 and G2 together per module in review.mjs. Approve G3 separately." (R-06)
- gates.md G2: move the UI/UX review out of G2. Run it as the UI check after the build (R-02).
- gates.md ADM table: add a column "Gate" with G0, G1, G2, G3 per phase (R-09).
- tracker.md: add a backlog table: requirement ID, priority, estimate, status (R-11). 522ae39 already adds one.
- status.md: add a 5-line daily status (R-12).
- pack.md: add a 5-line TOGAF-lite block for M (R-08). 522ae39 already adds an M template.
- review.mjs: one button for G1+G2; read `uiApproval` (R-03, R-06).

## Coverage (all 79 rules)

| Rule | Conflict | Duplicate | Why/check | R-01..R-16 |
|---|---|---|---|---|
| E17 | K-05, K-16 | D-01 | W-E17 | X-E17 |
| E33 | K-18 | – | W-E33 | – |
| E34 | K-12 | – | W-E34 | – |
| E01 | K-18 | D-08 | ok | – |
| E03 | – | D-07 | ok | – |
| E04 | K-00, K-01, K-02, K-14, K-16, K-17 | D-01 | W-E04 | X-E04 |
| E14 | K-00, K-01, K-02, K-03, K-04, K-14, K-15 | D-10 | W-E14 | X-E14 |
| E25 | – | D-10 | ok | – |
| E07 | K-05, K-07, K-08 | D-03 | ok | – |
| E32 | K-06 | – | ok | – |
| E08 | K-05, K-08 | – | ok | – |
| E28 | K-05, K-10 | D-02, D-03 | ok | – |
| E10 | K-05 | D-03 | ok | – |
| E09 | K-05 | D-03, D-11 | ok | – |
| E06 | K-13 | D-09 | ok | X-E06 |
| E26 | K-12 | – | W-E26 | – |
| E22 | – | – | W-E22 | X-E22 |
| C02 | K-00, K-17 | – | W-C02 | X-C02 |
| E20 | – | D-03 | ok | – |
| F01 | – | – | W-F01 | – |
| F03 | – | – | W-F03 | – |
| F19 | – | D-07 | W-F19 | – |
| F05 | – | – | W-F05 | – |
| F06 | – | – | W-F06 | – |
| F07 | – | D-08 | W-F07 | – |
| F09 | – | – | W-F09 | – |
| F10 | K-11 | – | W-F10 | – |
| F11 | K-11 | – | W-F11 | – |
| F12 | – | – | W-F12 | – |
| F13 | – | – | W-F13 | – |
| F14 | – | D-05 | W-F14 | – |
| F15 | – | D-04 | W-F15 | – |
| F16 | – | – | W-F16 | – |
| F17 | – | – | W-F17 | – |
| F20 | – | – | W-F20 | – |
| F21 | – | – | W-F21 | – |
| F22 | – | D-02 | W-F22 | – |
| F23 | – | – | W-F23 | – |
| F24 | – | – | W-F24 | – |
| F25 | K-06 | – | W-F25 | – |
| F26 | K-09 | – | W-F26 | – |
| M01 | – | – | W-M01 | – |
| M03 | – | – | W-M03 | – |
| M04 | – | – | W-M04 | – |
| M05 | – | – | W-M05 | – |
| M06 | – | D-08, D-11 | W-M06 | – |
| M08 | – | – | W-M08 | – |
| M09 | – | – | W-M09 | – |
| M10 | – | – | W-M10 | – |
| M11 | – | – | W-M11 | – |
| N03 | – | D-09 | W-N03 | – |
| N04 | – | – | W-N04 | – |
| P01 | – | – | ok | – |
| P02 | – | D-06 | ok | – |
| P03 | – | – | ok | – |
| P04 | K-09, K-10 | – | ok | – |
| P05 | – | – | ok | – |
| P06 | – | – | W-P06 | – |
| P07 | – | – | W-P07 | – |
| P08 | – | – | ok | – |
| P09 | K-13 | – | W-P09 | – |
| P10 | – | D-09 | ok | – |
| P11 | – | – | W-P11 | – |
| R01 | – | – | W-R01 | – |
| R02 | – | – | W-R02 | – |
| R04 | – | D-06 | W-R04 | – |
| R05 | – | – | W-R05 | – |
| O01 | – | – | W-O01 | – |
| B01 | – | – | W-B01 | – |
| B02 | – | – | W-B02 | – |
| B03 | – | – | W-B03 | – |
| B04 | – | – | W-B04 | – |
| B05 | – | – | W-B05 | – |
| B06 | – | – | W-B06 | – |
| B07 | – | – | W-B07 | – |
| B08 | K-10 | D-02, D-05 | W-B08 | – |
| B09 | – | – | W-B09 | – |
| B10 | – | D-04 | W-B10 | – |
| B12 | – | – | W-B12 | – |
