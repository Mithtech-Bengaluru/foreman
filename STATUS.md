# mithtech-kit: status

## Now
- 3.0.0 (rename to Foreman, `clean-install.mjs`) is on `main` and pushed to Forgejo (f4fc069..5fb63c5, gate 497/497), with the doctor test-timeout fix in 5fb63c5. Installed on the Mac that ran the kit-app work (2026-12-17). Windows and Linux are untested. The kit-app branches and worktrees were removed on 2026-12-17 after merge.
- Wireframe `docs/programs/foreman/wireframe-screens.html` (five screens and Settings) is committed; not yet approved for building.
- 2.6.0 is on Forgejo and the public GitHub repo, and installed on the MacBook Air (2026-12-15). The Mac mini runs 2.6.1 (checked 2026-12-15).

## Next
- **Next program `foreman-next`** (owner requests 2026-12-16, relayed from a side chat; size L; owner 2026-12-16: goes to the next developer; instruction set `docs/programs/foreman-next/prompt.md`, the next developer first installs the Linux version of Foreman, then runs it): (1) self-improving instructions: Claude switches off a working instruction that causes problems, reversibly, with reason, evidence and a proposed edit; never the guard, permissions, secrets, push, deploy, production or limits on Claude, where it only proposes; Inbox, re-enable, audit log, guard log feeds proposals; (2) Claude always asks in the session too, not only in Foreman; (3) Claude suggests MCP servers and tools, the user approves each install; (4) a local Foreman MCP server or CLI so Claude edits Foreman without computer use; (5) optional Claude Code and MiniMax installer steps with consent per download; (6) one rule source with generators per AI agent (Claude files untouched; AGENTS.md and others), a coverage table, and hook alternatives where an agent has none, after researching each agent's real hook support. Points 3 and 4 touch the MCP servers the owner parked on 2026-12-15: confirm first.
- 2.6.1 (`clean-install.py`, `tidy.mjs --apply`) is pushed and installed on the Mac mini. Tested on macOS in a sandbox home; not run on Linux, Windows or a real setup.
- Owner: choose from the open suggestions at the end of `docs/programs/kit-rules-review/second-cut.md` (per-rule table in `sorting.md`).
- Developer tools: measure again on 2026-12-29; run the 2.6.0 install once on a Windows computer (tool setup is untested there); restic is installed but has no backup target yet; GlitchTip and Uptime Kuma need hosting choices: `docs/programs/dev-tools/plan.md`.
- Frappe apps get no worked-out gate until `devSites` names one dev site in the local config.
- TonalDepth screen generator: owner wants it to cover everything (all platforms, page types, phones and devices). Prompt: `docs/programs/tonaldepth-screen-generator/prompt-extend.md`; run it in the tonaldepth repo. Foreman screen merges (wireframe `docs/programs/foreman/wireframe-merge.html`) are parked until then.
- TonalDepth screen generator: plan approved 2026-12-15 (branch `air/screen-generator-plan-df2108` in the `tonaldepth` repo); building runs on the Mac mini; no code pushed yet. When its page templates exist, change U01: approve each template once, then only a screenshot check, no wireframe.
- Owner: push `main` to the private GitHub copy if wanted.
- Owner: 2.x releases have no tags and the kit has no signing key, so `update.mjs --apply` refuses and `--rollback` goes to 1.6.6. Tag and sign, or cut the updater.
- Other repos: merge HANDOFF.md and `pending_work/` into STATUS.md. Needs a yes per repo.
- Guard: `echo '…git push --force…' | xargs echo` is blocked though harmless. A package file edit plus a plain install passes the new-dependency ask. `pkill`, `gh pr merge`, a plain push and a local `mysqldump` get no check.
- Not verified live: route guard's `updatedInput` fill, `worker.mjs` on Windows, a real pause across coordinators.
- Owner: name them, then set `devNamespaces` and `localDatabases` in this Mac's local config, or Kubernetes and Medusa writes keep asking.
- Owner, four script ideas, proposed by extending what exists: `programs.mjs pending` as "what needs me" and a report-only project check in `install.mjs --doctor` (both small); one release step shared with `maintain.mjs`, and one command to update all computers (both need the tag and signing decision).
- Owner: 88 links inside projects still point to the Mac mini's drive (frappe16 63, Polemarch_app 21, 000-marketing 4). Change nothing until the owner says whether the frappe16 bench runs on this Mac. Idea: show broken links in Foreman Work or Clean up.
- Overlap review 2026-12-15: 11 of 15 done. The coding folder CLAUDE.md no longer repeats E32, E28 and E25, and kit commits use the GitHub noreply address in this repo's git config. Open: Foreman screen merges, parked behind the screen generator.
- Phones and other devices: cloud sessions are parked (owner 2026-12-15: none planned soon). `install.mjs --cloud` and the setup script in `docs/cloud-sessions.md` stay ready; plugin hooks in cloud sessions are not verified. Phone notifications use Claude push through Remote Control only (owner's choice 2026-12-15): a failed gate and a waiting program ask for one PushNotification. Still open: screen checks lack iOS simulator and Android emulator captures; no Android rule or skill.
- Parked by the owner 2026-12-15: MCP servers from the kit (proposal: context7 for all, mlx-whisper and audio-analysis optional, infisical flagged against E10).
- Owner: version for the Foreman release (3.0 proposed, not confirmed). The Mac mini's untracked `pending_work/instructions-manager.md` is the same request as Foreman and stops `clean-install.py` there.
- **Foreman**: built and pushed (bac78d2, 2026-12-15): Work, AI and models, Instructions (sources, filters, Fix, hooks and blockers, a view per type), What Claude reads here, Analytics, removal of outside skills, plugins and MCP servers, a start shortcut, "Out of date" and "Twice" problems. Tested on macOS only. Open: the Claude tagging pass (needs the owner's go-ahead), update and release (needs the tag and signing decision). Plan: `docs/programs/foreman/plan.md`.

## Decided
- 2026-12-16: phone access to Foreman is not needed; Foreman and approval pages stay on 127.0.0.1 (owner, relayed from a side chat).
- 2026-12-15: cloud sessions load the kit through one environment setup script, not per-repo settings (cloud sessions skip repo marketplaces). Cloud sessions parked: no use planned soon. Phone notifications: Claude push only, no ntfy. Kit commits: GitHub noreply, kit repo only; old commits keep Gmail.
- 2026-12-15: owner approved the Foreman wireframes (`preview.html`, `wireframe-instructions.html`) and the recommendations: a synced skill is removed on this computer only; ccusage only for cost; the installer makes a Foreman shortcut; models stay preset per kind of work.
- 2026-11-18: the guard does not block or ask on plain pushes to main. The rule text needs the yes.
- 2026-12-08: Forgejo is the main remote; the sync job on the MacBook Air copies every push to the public GitHub repo (owner confirmed 2026-12-15), so nothing private goes in this repo. No npm package without a yes.
- 2026-12-14: voice stays on VoiceStudio; no MiniMax speech.
- 2026-12-15: at most 20 global rules; STATUS.md replaces handoff files; rule ids stay when a text changes. Cleanup never runs or is offered by itself, with one exception: consolidate ends with `tidy.mjs --merged` (merged branches and clean worktrees only). `/mithtech:tidy` is user-only.
- 2026-12-15: no unnecessary blockers in hooks and gates, and no excess test runs. New checks report only.
- 2026-12-15: faster workflow. Only the wireframe is approved for screens; one approval for a whole program; at most 3 sessions and 2 waves; no full test run or checker per unit (checker only for floors and large units); no prompt before local Docker starts.
- 2026-12-15: local sites hold no real data apart from the protected one, so local development runs without backup checks or prompts. Clean-up still asks once at the end.
- 2026-12-15: customer names never appear in this repo; their lessons use the source `inbox`. Old commits keep the names; the history is not rewritten.
