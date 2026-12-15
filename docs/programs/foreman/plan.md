# Foreman: plan and handoff
Saved 2026-12-15. Foreman is the kit's app: one product, one repo, one install (owner). The kit works the same when Foreman is closed. Technical names stay: repo `mithtech-kit`, plugin `mithtech`, commands `/mithtech:`.

## Owner's decisions
- Works on macOS, Windows and Linux. Runs on the user's own computer, without tokens.
- Find instructions by type, category, topic, time of reading, project. "Rule" means every instruction. Read and edit them there.
- Suggestions for tools, hooks, instructions, tests and workflow. Each shows how it helps, how it could slow work down, its effect on time, tokens and computer load, and which computer it came from, when and where.
- Main goal: less time lost to tests, blockers, gates, sessions and waves. No unnecessary blockers, no excess test runs. Cleanup never runs by itself, except as the last step of consolidate.
- Screens: the owner approves a wireframe only. Built with TonalDepth.
- Show and remove things that do not come from the kit. Show what was going on and what is pending in every project, and which projects and worktrees need cleanup.
- Control MiniMax and other AI agents: which one, for what, when, with which model.

## Built and tested on macOS (398 tests)
- `kit/foreman.mjs` (server, commands `report`, `suggest`, `accepted`, `done`), `kit/foreman/` (page), `kit/lib/inventory.mjs`, `insights.mjs`, `suggestions.mjs`, `runs.mjs`, `site.mjs`, skill `suggest`.
- Screens: Home, Instructions (six ways to sort, edit, move, retire, remove, undo), Suggestions, Workflow, Time and tokens, Scripts and tools, Clean up.
- `rules.mjs edit` and `rename`; `tidy.mjs --json` and `--pick`; `devtools.mjs` on Linux.
- Faster tests: `test-changed.mjs` runs side by side, sets up a Frappe app once and skips a run that passed on the same code; a worked-out gate runs lint and types first, side by side. `dev-sync.mjs` loads changed Frappe documents without a full migrate.

## Not built yet
1. **Work** screen: every project with branch, uncommitted and unpushed work, stashes, worktrees, unmerged branches, last commit, the Now and Next of its STATUS.md, running programs, and recent Claude sessions (transcripts hold `custom-title` and `last-prompt` lines). Actions: open the project, go to Clean up.
2. **AI and models** screen: Claude routes from `kit/routing.json` (work, model, effort), editable in the source checkout and checked with `route.mjs --check`, then `--sync-agents`. MiniMax on or off, and per use (copy, images, video, music, SEO, search), with its setup state; on the first Mac it is not set up (`minimax.envFile` is missing). Other agents found on the computer (programs and apps), each with on or off and a "use it for" text. Keep choices in the local config under `agents`. Claude must obey them: the session-start hook prints one line, and `minimax.mjs` refuses a use that is off.
3. Removing non-kit things: installed skills (move to the edits folder; a synced one needs `skills.mjs remove`), plugins (`claude plugin uninstall`), MCP servers.
4. Cleanup across all projects at once: a list first, removal per project.
5. Suggestions from other computers, only if the owner turns sharing on. Never through this repo: it is public.
6. A desktop shortcut or a simple start command for people who do not use a terminal.
7. From the owner's earlier brief on the other Mac (2026-12-15, "instructions manager", now part of Foreman):
   - Flag generated copies that differ from their source: the kit block in the global CLAUDE.md, RULES.md, the rule blocks in skills (`rules.mjs --check` finds them), and an installed kit that is older than the source.
   - Flag the same instruction in two places when neither is a kit rule, for example two project files or a memory and a project file. `problems()` compares with kit rules only.
   - List STATE files beside HANDOFF and STATUS files.
8. Not tested: Windows, Linux, `dev-sync.mjs` on a real site (only `--dry-run`), phones and narrow windows, keyboard-only use.

## Overlaps to settle (check each before cutting)
| Overlap | Suggested owner |
|---|---|
| `review.mjs` has its own server and page for approvals | Foreman shows the packs and "Approve everything"; keep its file format |
| `tidy.mjs rules` and `inventory.mjs problems()` find the same repeats and retired ids | `problems()`; tidy calls it |
| `conflicts.mjs` lists instruction files itself | `inventory()` |
| `programs.mjs pending` and the Work screen | One function, two outputs |
| `install.mjs --doctor`, `devtools.mjs` and the Tools screen | Doctor stays the check; Foreman shows its result |
| ccusage and the token numbers in `insights.mjs` | Keep one; ccusage also shows cost |
| `update.mjs`, `install.mjs --update`, `clean-install.py`, `maintain.mjs`, `ship.mjs` | One way to update, one way to release. Needs the tag and signing decision |
| Frappe skill says `bench migrate`; `dev-sync.mjs` is faster | Sync while building, migrate for patches, the gate and production |
| Cleanup wording in orchestrate, consolidate and tidy | `tidy.mjs` does the work; the skills only say when |
| Guard site rules and `site.mjs` | One function for both |
| The Workflow screen (`workflow.json`) repeats E04, P09 and P16 | Keep the rules as the source; a test should fail when a named rule is gone |

## When each tool runs
| Moment | What runs | Who starts it | Wired today |
|---|---|---|---|
| Session start | Skill to load, STATUS.md | Hook | Yes |
| Finding code | Code navigation, index | Claude | Yes |
| While building | `typecheck.mjs`, `test-changed.mjs` | Claude | Worker file only; not in the stack skills |
| After a DocType change | `dev-sync.mjs` | Claude | No |
| Rename in many places | ast-grep recipe | Claude | Yes, pattern |
| A screen changed | `screens.mjs` | Claude | Rule U01 |
| A merge | Mergiraf, rerere | Git | Yes |
| Before a push | `gate.mjs`, then gitleaks, Ruff and Semgrep on changed lines | Claude | Yes |
| End of a program, or consolidate | `tidy.mjs --merged` | The skill, after the owner's yes | Yes |
| Once a month | Foreman Clean up, Knip, OSV-Scanner, old Rust builds | The owner | By hand |
| Once a week | Foreman Suggestions and Time and tokens | The owner | By hand |
| Each night | restic | Nobody yet | No: needs a backup place |

## Evidence from the first Mac, 14 days
Full migrations 14.0 hours (196), Frappe tests 10.7 hours (911), new or restored sites 7.4 hours (52), other tests 5.5 hours, backups 2.4 hours. 268 questions waited 71.6 hours, nights included. 51 blocks for reading secrets; many of those still blocked are ssh commands that only name a key.
