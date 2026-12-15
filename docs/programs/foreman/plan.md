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

## Built and tested on macOS (413 tests)
- `kit/foreman.mjs` (server, commands `report`, `suggest`, `accepted`, `done`, `work`), `kit/foreman/` (page), `kit/lib/inventory.mjs`, `insights.mjs`, `suggestions.mjs`, `runs.mjs`, `site.mjs`, `work.mjs`, `agents.mjs`, `outsiders.mjs`, `approvals.mjs`, `programs.mjs`, `shortcut.mjs`, skill `suggest`.
- Screens: Home, Work, Instructions (six ways to sort, edit, move, retire, remove, undo), Suggestions, Workflow, AI and models, Time and tokens, Scripts and tools, Clean up (with "Not from the kit"). Wireframe of the new screens: `preview.html` (made-up data).
- Work: 157 repos on the first Mac in about 6 s, cached 5 minutes. Quiet projects (nothing open, no work for 30 days) are folded away.
- AI and models: choices live under `agents` in the local config. Claude obeys: the session-start `agents:` line, and `minimax.mjs` exits 3 for a use that is off.
- Removal: a skill moves to `~/.claude/skills/.trash` (a synced one also goes into `skillsExclude`, so only this computer drops it); a plugin keeps its install line; an MCP server keeps its settings without secret values, in `~/.claude/mithtech-kit/removed/`.
- Start without a terminal: the installer makes a shortcut; a second start opens the running Foreman.

## Not built yet
1. Suggestions from other computers, only if the owner turns sharing on. Never through this repo: it is public.
2. Flag generated copies that differ from their source (kit block in the global CLAUDE.md, RULES.md, skill rule blocks, an installed kit older than the source); the same instruction in two places when neither is a kit rule; STATE files beside HANDOFF and STATUS.
3. Not tested: Windows, Linux, the shortcut on a real Desktop, `dev-sync.mjs` on a real site (only `--dry-run`), a plugin or MCP removal with the real `claude` program, the review page in Foreman with Mermaid, phones and narrow windows, keyboard-only use.

## Built 2026-12-15 after the owner approved both wireframes (points 1 to 7 below; point 8 waits)
- Instructions: three sources, combined filters, Fix with preview and undo, hooks and blockers problems with a command tester, a view per type. What Claude reads here. Analytics from `usage.mjs` (an index that reads only new records). Lesson proposals; `rules.mjs retire` works for lessons. The guard keeps a report-only log of asks and blocks (`guard.jsonl`).
- Lesson retirement needs 60 days of records: the index starts on 2026-11-18, so the first proposals come after 2027-01-17.

## The owner's requests (2026-12-15)
1. Instructions, separated: Kit (rules, lessons, kit skills, agents), This computer (global CLAUDE.md, settings, outside skills, plugins, MCP), Projects. Never one mixed list.
2. Filters that combine: source, type, project, when Claude reads it, has a problem, changed recently. "Plan or brief" hidden by default.
3. Fix: a Fix action per problem (repeat, conflict, retired id, too long) with a preview; "fix all of this kind in this set"; copy and one undo as now.
4. A view per type: rules (editor as now); lessons (sort, use count); project files and memories (problems on their lines, merge duplicate memories); path rules (glob tester); skills, commands, agents (trigger, use count, on or off, remove); hooks and permissions (type a command, see allowed, asks or blocked and by which rule); MCP servers and plugins.
5. Analytics per project, from local records only (incremental index of the transcripts, no hooks): start load split kit / computer / project with token cost; use of each skill, command, agent and hook, unused 30 days flagged; questions and waits; guard blocks and asks traced to rules; test, gate, migrate and site time; the week before and after an instruction changed.
6. Lessons: sort the 173 into check / path rule / retire, shown in Foreman for the owner's yes; log when a lesson is searched or cited; retire after 60 unused days. Ids stay.
7. Scopes from structure only (path globs, skill, project, hook matchers, permissions) and a "What Claude reads here" view: a project and a task, the instructions that apply and their token cost. Report only.
8. Only after the owner's go-ahead: a Claude tagging pass (new or changed items only, cached by hash) for scopes and purposes, with a kit list of Claude Code built-ins, reporting pairs that do the same job.

## Overlaps
| Overlap | Now |
|---|---|
| `review.mjs` has its own server and page | Done: logic in `lib/approvals.mjs`; Foreman serves the page behind its key; `review.mjs` stays a thin command; same file format |
| `tidy.mjs rules` and `problems()` | Done: tidy calls `problems()` |
| `conflicts.mjs` lists instruction files itself | Done: `userFiles()` in `inventory.mjs`, same files as before |
| `programs.mjs pending` and the Work screen | Done: `lib/programs.mjs` |
| `install.mjs --doctor`, `devtools.mjs` and the Tools screen | Checked: no repeat. Doctor checks the kit, devtools the tools; the Tools screen shows both |
| ccusage and `insights.mjs` | Done: insights owns tokens; ccusage is the "Cost per day" button only (owner to confirm) |
| `update.mjs`, `install.mjs --update`, `clean-install.py`, `maintain.mjs`, `ship.mjs` | Open: needs the tag and signing decision |
| Frappe skill `bench migrate` and `dev-sync.mjs` | Done: sync while building; migrate for patches, the gate and production |
| Cleanup wording in orchestrate, consolidate and tidy | Done: `tidy.mjs --pick` does the removal; the skills say when |
| Guard site rules and `site.mjs` | Done: `site.mjs` owns them |
| Workflow screen repeats E04, P09 and P16 | Done: a test fails when a named rule is gone |

## When each tool runs
| Moment | What runs | Who starts it | Wired today |
|---|---|---|---|
| Session start | Skill to load, STATUS.md | Hook | Yes |
| Finding code | Code navigation, index | Claude | Yes |
| While building | `typecheck.mjs`, `test-changed.mjs` | Claude | Yes: worker file and every stack skill |
| After a DocType change | `dev-sync.mjs` | Claude | Yes: Frappe skill and worker file |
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
