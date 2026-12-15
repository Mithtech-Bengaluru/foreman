# Developer tools: plan (steps 1 and 2 approved 2026-12-15)
Taken over 2026-12-15 from the side chat "btw: Git workflow tools suggestion". Nothing is installed.
Owner's words: "It should help us building stuff and reduce workload on both claude and me." "remove all instructions that now become redundant and also update the instructions that need to be updated and show me the interface."
Principle: scripts, git and the gate run the tools; no new rules. An instruction goes only when its replacement works.

## Checked on this Mac (Homebrew, 2026-12-15)
- Already set up: sccache as the Cargo wrapper (10 GB limit, on the external drive) and 4 build jobs; rust-analyzer.
- Available: mergiraf 0.20.0 (GPL-3.0), ast-grep 0.51.3 (MIT), cargo-nextest 0.9.152 (Apache-2.0), lefthook 2.3.2 (MIT), gitleaks 8.30.1 (MIT), ruff 0.17.7 (MIT), semgrep 1.189.0 (LGPL-2.1), typescript-language-server 6.1.0 (MIT, Apache-2.0), pyright 1.1.414 (MIT), osv-scanner 2.7.1 (Apache-2.0). Squawk is not in Homebrew.
- Claude's official plugin list has typescript-lsp, pyright-lsp and rust-analyzer-lsp.
- Gates: of the repos directly under the coding root, only API_endpoint_finder, Nexus, mithtech-kit and tonaldepth have `.claude/gate`; equisynt and equisynt-site have an npm gate. No app in the Frappe bench has `.claude/gate`.

## Steps
1. Done in 2.5.0. Kit only, no install: quiet gate output with a log file; `test-changed`; pattern "rename across apps".
2. Done on the MacBook Air 2026-12-15 (Mac mini not yet). This Mac: git rerere, Mergiraf as merge driver, ast-grep, the TypeScript and Python LSP plugins. Rust LSP later: rust-analyzer needs a lot of memory.
3. Done in 2.6.0, in the kit and not in each repo: a worked-out gate for repos without one; gitleaks, Ruff and Semgrep on changed lines, report only; cargo-nextest in test-changed. Dropped: Lefthook (about 80 repos to edit, and one more thing that blocks) and Biome (no need shown). Turborepo waits until a repo's build is measured as slow. Owner, 2026-12-15: "I don't want unnecessary blockers in hooks and gates" and "Don't run unnecessary or excess tests".
4. Own programs, all before the next release (owner, 2026-12-15): TonalDepth screen generator with Playwright screenshot comparison (planning started), GlitchTip, Uptime Kuma, restic with restore tests (waiting for the choice of host; the home cluster was offline on 2026-12-15).
- On demand: Knip and OSV-Scanner through `/mithtech:tidy`; Copier; Orval or openapi-typescript. Nice to have: mise, just, git-cliff, difftastic. Skip: Git Town, Graphite, Renovate.
- Owner's choice on the tool page, 2026-12-15: keep mergiraf, rerere, ast-grep, code navigation, gitleaks, Ruff, Semgrep, cargo-nextest, sccache, OSV-Scanner; add restic, Playwright, Knip, TypeScript 7, ccusage, cargo-sweep; Squawk removed; Colima stays instead of OrbStack.
- TypeScript 7 trial on one site: same 2 errors, 4.5 s instead of 14.8 s.
- Setup on another computer: the kit install does it (macOS, Windows). Not yet run on Windows. npm `typescript-language-server@6.1.0` with `typescript@5.9.3` (Homebrew's TypeScript 7 has no tsserver, so the language server fails with it). Merge driver in `~/.config/git/attributes` and the global git config; `package-lock.json` keeps git's own merge. Plugins `typescript-lsp` and `pyright-lsp` from `claude-plugins-official`.
- Baseline before step 2 (`measure.py`; 40 turns with 1 to 5 edits, last 14 days, median / 75th percentile): 7 / 65 minutes (waits for the user count too), 8,272 / 25,309 output tokens, 53,046 / 111,648 new input tokens, 17 / 36 tool calls, 55,749 / 148,173 characters of tool output.
- Measure small updates again after each step (next: 2026-12-29). Drop a tool that saves nothing in two weeks.

## Instructions and what replaces them
| Instruction | Change | When |
|---|---|---|
| `worker.md` step 4, worker.mjs prompt, P09 (worker part) | "Run `test-changed`" | Step 1 |
| P17 | Keep the order of work; the how-to goes to the pattern | Step 1 |
| `tidy` deps area | Knip and OSV-Scanner do the scan | When added |
| N03, O01 | Shortened: the gate does that part | Done in 2.6.0 |
| F15, F16, M10, R02 | Stay: the checks report only and do not cover all of them | - |
| R04, P02 | Stay: the 4-job limit is set on this Mac, not checked on others | - |
| E07, E08, E10, E28, E09 | Stay: gitleaks and the guard do not cover them fully | - |

Conflict to watch: sccache and incremental builds.
