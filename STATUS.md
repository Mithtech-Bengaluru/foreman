# Foreman: status

## Continue on new account
- Resume: `ORCHESTRATE resume rules-audit` in `/Volumes/bay/Coding/foreman` (state: `docs/programs/rules-audit/`, tracker lists what is left).
- Left from the rules audit (3.0.8): orchestrate SKILL.md is 1,369 words (target about 1,050); frappe-dev 829 (target about 710); the E26 desktop hint check is not built; lessons RG09, OG26, OG10 have no destination file; N03 retires once the Next.js template names it.
- The consolidate session for the account move deletes the finished audit sessions; this repo has no other open work.

## Now
- 3.0.8 (2026-12-20): rules audit done (98 rules; findings in `docs/programs/rules-audit/findings/`). Global rules 17 to 16 (C02 into E37); P03, P10 retired; stack and workflow text fixed; 8 report-only checks in `check-changed.mjs`; guard asks less on `git checkout`, `worktree remove --force`, `rm -r $VAR`; route guard follows an effort change in the same turn; protected sites only in the local config. Words loaded: 6,353 to 5,480.
- 3.0.3 to 3.0.7 (2026-12-20): repo renamed to `foreman`; consolidate script; rule E37. Owner still renames the remote repos, then `git remote set-url origin https://git.po5.in/mithtech/foreman.git`. MacBook Air move: `docs/programs/foreman-rename/air-steps.md`.
- 3.0.2: route guard; other computers need `install.mjs`. Windows and Linux untested. Wireframe `docs/programs/foreman/wireframe-screens.html` not yet approved.

## Next
- **`foreman-next`** (L, goes to the next developer): `docs/programs/foreman-next/prompt.md`. Points 3 and 4 touch the MCP servers parked 2026-12-15: confirm first.
- Owner: open suggestions in `docs/programs/kit-rules-review/second-cut.md` not taken up by the rules audit; outside skills overlapping kit rules (impeccable, refero-design, design-taste-frontend, `run` against Offload); old Claude project folders for removed paths.
- Owner: tag and sign 2.x and 3.x, or cut the updater (`update.mjs --apply` refuses; `--rollback` goes to 1.6.6).
- Owner: name `devNamespaces`, `localDatabases` and one `devSites` entry in the local config (Kubernetes and Medusa writes keep asking; Frappe has no worked-out gate).
- Owner: 88 links in frappe16, Polemarch_app and 000-marketing point to the Mac mini drive; change nothing until the owner says where the frappe16 bench runs.
- Guard gaps: `pkill`, `gh pr merge`, a local `mysqldump` get no check; `xargs echo` of a force-push text is blocked.
- Developer tools: measure again 2026-12-29; Windows install untested; restic has no target; GlitchTip and Uptime Kuma need hosting (`docs/programs/dev-tools/plan.md`).
- TonalDepth screen generator: plan approved 2026-12-15, runs in the `tonaldepth` repo (`docs/programs/tonaldepth-screen-generator/prompt-extend.md`); Foreman screen merges wait for it.
- Other repos: merge HANDOFF.md and `pending_work/` into STATUS.md, one yes per repo. Owner: four script ideas (`programs.mjs pending`, project check in doctor, shared release step, update all computers).
- Parked: cloud sessions; MCP servers from the kit; Android rule and emulator captures. Foreman (bac78d2): Claude tagging pass waits for the owner.

## Decided
- 2026-12-20 (rules audit, review page): a `/ship` the owner types in the session chat is the E07 push yes; lesson sources name stacks, not projects; protected sites live only in the local config; C02, P03, P10 retired.
- 2026-12-20: the kit has one folder per computer, inside the coding folder (`/Volumes/bay/Coding/foreman` on the Mac mini); no second clone in the home folder.
- 2026-12-20: the repo, remotes and folders are named `foreman`; the company name Mithtech stays (catalogue, package scope, Forgejo org).
- 2026-12-16: phone access to Foreman is not needed; Foreman and approval pages stay on 127.0.0.1 (owner, relayed from a side chat).
- 2026-12-15: cloud sessions load the kit through one environment setup script, not per-repo settings (cloud sessions skip repo marketplaces). Cloud sessions parked: no use planned soon. Phone notifications: Claude push only, no ntfy. Kit commits: GitHub noreply, kit repo only; old commits keep Gmail.
- 2026-12-15: owner approved the Foreman wireframes (`preview.html`, `wireframe-instructions.html`) and the recommendations: a synced skill is removed on this computer only; ccusage only for cost; the installer makes a Foreman shortcut; models stay preset per kind of work.
- 2026-11-18: the guard does not block or ask on plain pushes to main. The rule text needs the yes.
- 2026-12-08: Forgejo is the main remote; the sync job on the MacBook Air copies every push to the public GitHub repo (owner confirmed 2026-12-15), so nothing private goes in this repo. No npm package without a yes.
- 2026-12-14: voice stays on VoiceStudio; no MiniMax speech.
- 2026-12-15: at most 20 global rules; STATUS.md replaces handoff files; rule ids stay when a text changes. Cleanup never runs or is offered by itself, with one exception: consolidate ends with `tidy.mjs --merged` (merged branches and clean worktrees only). `/foreman:tidy` is user-only.
- 2026-12-15: no unnecessary blockers in hooks and gates, and no excess test runs. New checks report only.
- 2026-12-15: faster workflow. Only the wireframe is approved for screens; one approval for a whole program; at most 3 sessions and 2 waves; no full test run or checker per unit (checker only for floors and large units); no prompt before local Docker starts.
- 2026-12-15: local sites hold no real data apart from the protected one, so local development runs without backup checks or prompts. Clean-up still asks once at the end.
- 2026-12-15: customer names never appear in this repo; their lessons use the source `inbox`. Old commits keep the names; the history is not rewritten.
