# foreman-next: instruction set for the next developer

Run this after you have installed the Linux version of Foreman (`.AppImage` or `.deb`, see HANDOVER.md) on your computer and the kit-app handover (`docs/programs/kit-app/HANDOVER.md`) is done. The owner asked for these on 2026-12-16; the next developer builds them, not the kit-app team.

Start a Claude Code session in this repo and paste:

> Read docs/programs/foreman-next/prompt.md and run it with the orchestrate skill. Confirm the points with the owner first, then write the plan and ask for one approval.

## Rules for this program
- Size L: use `/foreman:orchestrate`. Confirm the points, write the packs, get one approval on the review page. Build nothing before it.
- Ask the owner one question at a time, 2 to 4 options, recommended first.
- MCP servers from the kit were parked by the owner on 2026-12-15. Units 1 and 2 add MCP suggestions and a Foreman MCP connector: confirm with the owner that this lifts the park before planning them.
- No push, publish, release or install on another computer without the owner's yes in the session's chat.

## Units, in order (sizes are the side chat's estimates)

### Unit 1: ask in the session, suggest tools, Foreman CLI (about 100k)
- **Ask in the session (request 2):** "Claude will always ask users in the session itself also." Every question Foreman shows (Inbox, approvals) is also asked in the Claude session that raised it, not only in Foreman.
- **Tool and MCP suggestions (request 3):** Claude suggests MCP servers and tools that would improve the work. The user approves each install. It is built into Foreman (a suggestion kind) and into the session.
- **Foreman CLI (request 4a):** "Claude shouldn't need to access computer to edit Foreman." Extend `node kit/foreman.mjs suggest` with `disable`, `enable` and `propose` commands, so Claude changes Foreman without computer use.

### Unit 2: self-improving instructions (request 1) and the Foreman MCP connector (request 4b)
- Owner's words: "Claude and humans should be able to edit or stop any instruction causing problems."
- Claude may switch off only working instructions: skill steps, lessons, style, path rules. Each switch is reversible and has a reason, evidence and a proposed edit.
- **Safety limit:** Claude never switches off the guard, permission rules, secret rules, push, deploy or production rules, or anything that limits Claude itself. For those it only proposes.
- Foreman Inbox shows each issue with the proposed edit. A human can turn it back on with or without accepting Claude's plan. A human re-enable stops repeat switch-offs for the same reason.
- Keep an audit log. The guard log (worked-around blocks, asks always answered yes) feeds proposals.
- A local Foreman MCP connector exposes the same commands as unit 1's CLI.
- **Human-only rule pause (owner, 2026-12-16):** in Foreman, a person can pause one guard rule, critical rules included (force-push, secrets, production), for a set time or for one project, with a reason. Every pause is logged and ends by itself. Claude can never create, extend or remove a pause: the guard blocks Claude from writing the pause file, and Foreman asks for the person's confirmation in its own window.

### Unit 3: Claude Code and MiniMax installers (request 5)
- "Foreman should come with Claude and MiniMax installer."
- Optional first-run steps that use each vendor's official installer, with the user's consent per download.
- First find out which MiniMax tool the owner means (agent CLI, MCP servers or another) before planning.

### Unit 5: two-way organisation rule sync (owner, 2026-12-16)
- Goal: every computer in the organisation (macOS, Windows, Linux) runs the same instruction sets, and each user approves their own rule intake.
- Edit anywhere: a user edits or proposes a rule in Foreman. Foreman sends it to the organisation's source (the Forgejo repo, as a pull request or through the existing `inbox` branch of `kit/scripts/contribute.mjs`) with the reason and the diff. No secret or personal address goes in.
- Review: an admin or the rule's owner approves, changes or rejects it. Required safety rules (guard, permissions, secrets, push, deploy, production) need the admin.
- Release: approved changes ship as a new signed rule set. This needs the owner's tag and signing decision first.
- Intake: Foreman's Inbox shows each new, changed or removed rule as a diff with Accept, Keep mine or Later. Required rules apply with a notice and cannot be declined.
- Visibility: Foreman shows which computer runs which rule set, and local edits that differ from the organisation's. A rule set can roll back to the previous signed release.
- Reuse: `kit/rules/*.md` and `rules.mjs`, the `inbox` branch, Foreman Instructions and Inbox, the signed updater. Rough size: 150k to 250k tokens.

### Program 4: other AI agents (request 6)
- Owner's words: "Keep all the Claude commands separate and don't mess with them for compatibility with other AI agents including MiniMax; include a way to convert and keep all the rules; look for hook alternatives for all other AIs including MiniMax."
- Research each agent's real hook and rule support first. Do not assume MiniMax's.
- One canonical rule source (`kit/rules/*.md`). Generators write each agent's files (for example `AGENTS.md` and per-agent configs). Claude's files stay untouched.
- A coverage table per agent: which rules each one enforces, which it only reads, which it cannot follow.
- Where an agent has no hooks, use stand-ins: git hooks, the gate, permission configs or a command wrapper.
- This is a program of its own: plan it separately after units 1 to 3.
- Decision note, not approved: `docs/programs/foreman-next/multi-agent-harness.md` (options: rule generators, thin driver, own runtime). The owner decides before any of it is built.
