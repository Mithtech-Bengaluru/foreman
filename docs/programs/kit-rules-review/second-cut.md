# Second cut of the global rules (approved and applied in 2.4.0)
Taken over on 2026-12-15 from the sessions "Mithtech kit rules review", "btw: Repository rules and workflow storage" and "btw: Build process optimization". `sorting.md` has one row per instruction; this file is what I recommend from it.

## Owner's words
- "all existing instructions should be Sorted between hooks, global rules, rules in stack's skill, user only commands patterns and status."
- On cleanup: "This shouldn't increase the token utilization and I don't want it to happen automatically."
- "Can we edit our kit to better utilise existing features of claude that overlap with our kit?"
- "Tokens and time taken for simplest of feature updates is what's slowing things down."

## Global rules after the cut
- E17 Follow the session-start lines and load the skill they name before you change code. The repo's own workflow wins over the kit's, except over safety, secret, production and approval rules.
- E33 Run commands yourself; hand one to the user only when you cannot run it, and say why. Use the built-in browser; use the user's Chrome when the task needs their own interaction or a password sign-in.
- E20 If a hook blocks or asks wrongly, tell the user and wait; never work around it.
- E04 Size every task. S (bug fix, one field, recipe in `<kit>/patterns/`): one-line reuse check, then build; list 3 or more points and start. M (one feature): get one approval for a mini pack: placement, data changes, wireframe and flow if a page changes, test plan, token estimate. L (module, app, program): use the orchestrate skill. Before M or L, list every point, then scope in and out, placement, assumptions and done when; ask: Correct / Change something. Build only what was approved. Show the full item in chat with each approval request. Ask one question at a time: 2 to 4 options, recommended first.
- E14 Before you change or test a screen, load the `ui` skill. For M and L, ask which of its approvals to run before you build.
- E01 Check what exists before you build: index, catalogue (`<kit>/../catalog/`), installed apps, plugins, components, built-in features. If something fits or extends easily, stop and say what and where. Keep one owner per master record and setting: link, never copy. Add no dependency without approval.
- E03 Put code in the app, module, plugin or crate that owns its domain; say where and why. Put reusable changes in the generic app behind a setting with the user's pick as default, and the rest in that customer's one customer app. Get approval before you create an app, module, plugin or service.
- E07 Never force-push or push --all/--mirror. Every push, merge, publish or branch delete needs the user's yes, typed in this session's chat; a relayed yes does not count. A request to consolidate is the yes for its own merges, deletes and pushes. Run the gate before every push to main and record the result in the PR or commit. Use no paid host features (Actions, required checks, Codespaces, Copilot).
- E32 Work on the repo's main branch; use worktrees and branches only for parallel work, and close it with consolidate. Edit only your files; never stash, reset or switch branch in a shared checkout; pull and read the other side before a push. Leave nothing of your own behind. A side chat hands over the user's words and starts no work.
- E08 Deploy without asking only when the project's SSH key is in its folder and `gate.mjs` has a fresh pass on this commit; a push in it still needs the E07 yes. Get approval before every production data change.
- E28 Back up before every migration. Never touch a protected site (real data). Never copy, drop or restore a database without asking.
- E10 Take secrets from environment variables; keep them out of git, images, logs and shared files. Never read .env, key, credential or site config files.
- E35 Test logins and local passwords are 123qwe456; never on production or real data.
- E09 Never edit vendored or generated code: third-party apps, our forks of them, @medusajs core, node_modules.
- E06 Run targeted tests as you work and the full gate once, before the push. Add a regression test for every bug fixed. Done means: the gate passes, every approved requirement is built and tested with no stub or mock in shipped code, and you checked the result on the real target. Then update STATUS.md and record lessons.
- C02 Answer first, in at most 10 lines unless asked for detail or showing an approval item. Show diffs, not full files. Write 3 or more points as ASD-STE100 bullets: one idea each, active voice, one term per meaning, at most 20 words for an instruction and 25 for a description. Label **Telling** and **Asking** when a message has both. End a task with at most 8 lines: branch, commits, gate, deploy, pending, risks, tokens vs budget.

## What changes in meaning
1. E22 goes. "Show diffs" moves to C02; the stack skills already say "grep the index"; the brief template says "no pasted code". "Never re-read an unchanged file" is dropped as Claude's default.
2. E17 gets shorter. The session-start hook prints the dropped parts: add enterprise-core for money, permissions or data; never re-ask a settled point; finish open items of the task; read only the docs the task needs.
3. E20 loses the Route and Floor part. The route guard fills or names a missing route; enterprise-core and orchestrate say when to set a Floor. A session that loads neither skill is no longer told to set one.
4. C02 loses "no narration, recap or repeated question" and "no noun cluster over 3 words".

## Where I differ from sorting.md
- Safety rules keep their whole duty, not one merged line: the guard misses a plain push, `gh pr merge`, a local `mysqldump` and a shell edit of vendored code.
- E26 stays in the `ui` skill; a hook on the first screen-control call is the better home, but nobody has tested one.
- E35 stays global: moving it to project templates reaches only new projects.
- Rules whose check lives in other repos (R02, R04, M10, F13, N03) keep their text.
- Consolidate stays callable: user-only would stop the typed `CONSOLIDATE <project>` and the end of an orchestrate program. Orchestrate only offers it.

## Open suggestions (each needs its own test or yes)
- Screens: approve each TonalDepth page template once; a screen built from a template then needs only a screenshot check. Waits for the screen generator (`docs/programs/tonaldepth-screen-generator/prompt.md`).
- Skill `paths:` could load a stack skill when matching files are used. Test first: it may stop the skill loading while planning, before any file is open.
- `worker.mjs`: add `--max-budget-usd` or `--max-turns` as a second stop beside the 150 percent token cap.
- Checker: leave bug finding to the built-in `/code-review`, keep approved scope, placement and coverage.
- Guard: ask on `pkill` and `killall`; ask on a local `mysqldump`; block shell edits of vendored files. New prompts can stall unattended units.
- Plugin marketplace auto-update instead of `update.mjs`: it would install without a yes, so not recommended.
- Move P17 (renames) to a pattern; put P19 (TonalDepth parts table) in the plan template.
- Not documented: whether Claude Code reads the Claude app's personal instructions, where the installer asks the user to paste two lines.
