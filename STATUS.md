# mithtech-kit: status

## Now
- 2.5.0 is on Forgejo and installed on the MacBook Air (clone `~/mithtech-kit`). 2.6.0 (developer tools steps 2 and 3) is on local `main`; no push, release or install until step 4 is finished too (owner, 2026-12-15).

## Next
- Owner: choose from the open suggestions at the end of `docs/programs/kit-rules-review/second-cut.md` (per-rule table in `sorting.md`).
- Developer tools: measure again on 2026-12-29; run the 2.6.0 install once on a Windows computer (tool setup is untested there); restic is installed but has no backup target yet; GlitchTip and Uptime Kuma need hosting choices: `docs/programs/dev-tools/plan.md`.
- Guard tests: add the here-doc and `ssh`/`eval`/`xargs` force-push cases to `kit/tests/run.mjs` once 2.6.0 is installed (the 2.5.0 guard blocks writing them).
- Frappe apps get no worked-out gate until `devSites` names one dev site in the local config.
- TonalDepth screen generator: plan approved 2026-12-15 (branch `air/screen-generator-plan-df2108` in the `tonaldepth` repo); building moves to the Mac mini. This release waits for waves 1 and 2. When its page templates exist, change U01: approve each template once, then only a screenshot check, no wireframe.
- Owner: push `main` to the private GitHub copy if wanted; install the newest release on the Mac mini.
- Owner: 2.x releases have no tags and the kit has no signing key, so `update.mjs --apply` refuses and `--rollback` goes to 1.6.6. Tag and sign, or cut the updater.
- Other repos: merge HANDOFF.md and `pending_work/` into STATUS.md; cut the TonalDepth and branch sections of the coding root CLAUDE.md to pointers. Needs a yes per repo.
- Guard: a package file edit plus a plain install passes the new-dependency ask. `pkill`, `gh pr merge`, a plain push and a local `mysqldump` get no check.
- `git ship` trusts a stale local `origin/HEAD`.
- Not verified live: route guard's `updatedInput` fill, `worker.mjs` on Windows, a real pause across coordinators.
- Owner, not approved yet: loosen checks for local development. No backup check before a dev-site migration (first name the local sites with real data), no question for a local Medusa migration, stopping or removing local containers, `offload down` without `--workspace`, writes in the own Kubernetes dev namespace, or dev-only packages; "name the site" for a site in a variable; full run per unit for money and permissions; disk floor 30 GB. Recommended: all of these, and keep the clean-up question.

## Decided
- 2026-11-18: the guard does not block or ask on plain pushes to main. The rule text needs the yes.
- 2026-12-08: Forgejo is the main remote; the sync job on the MacBook Air copies every push to the public GitHub repo (owner confirmed 2026-12-15), so nothing private goes in this repo. No npm package without a yes.
- 2026-12-14: voice stays on VoiceStudio; no MiniMax speech.
- 2026-12-15: at most 20 global rules; STATUS.md replaces handoff files; rule ids stay when a text changes. Cleanup never runs or is offered by itself (`/mithtech:tidy` is user-only).
- 2026-12-15: no unnecessary blockers in hooks and gates, and no excess test runs. New checks report only.
- 2026-12-15: faster workflow. Only the wireframe is approved for screens; one approval for a whole program; at most 3 sessions and 2 waves; no full test run or checker per unit (checker only for floors and large units); no prompt before local Docker starts.
