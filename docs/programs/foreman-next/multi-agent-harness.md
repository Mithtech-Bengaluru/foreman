# Decision note: a multi-AI harness with Foreman

Status: proposal, 2026-12-17. Not approved. Nothing is built.

## The idea
One driver that runs Claude, MiniMax and other AI agents on the same tasks, with Foreman's rules, guard and Instructions applied to all of them.

## What Foreman already gives
- Rules in one source (`kit/rules/*.md`), read by `rules.mjs`.
- The guard (Rust `foreman-hook` and the Node fallback), which only Claude Code's hooks call.
- The gate (`.claude/gate`): tests, rules and skills check, run before every push.
- Instructions management in the Foreman app.
- The orchestrate skill for plans and worker sessions.

## Options
1. **Rule generators only** (program 4 as already written). Each agent gets its own files, such as `AGENTS.md`. No driver. Smallest step; enforcement is git hooks and the gate.
2. **Thin driver** (recommended). A small command that sends one task to any agent's own CLI or API, with the Foreman rules injected and the gate run on the result. Enforcement moves to the gate and git hooks, because other agents may have no hooks. Builds on option 1.
3. **Own agent runtime.** We write the tool loop, permissions, sandbox and session UI. Largest cost; rebuilds what Claude Code already provides; not recommended.

## Risks
- Agents without hooks cannot be stopped mid-action by the guard. The gate and git hooks catch only what reaches commit or push.
- MiniMax tools are not yet verified for coding work. Its current role is creative work (`foreman:creative`), and the voice rule keeps speech on VoiceStudio.
- Each agent has its own permission model. A coverage table must show which rules each one enforces, reads only, or cannot follow.
- Unattended runs need the owner's rules on consent and spending.

## Decisions needed from the owner
1. Option 1, 2 or 3? (Recommended: 2.)
2. Which agents first, besides Claude? (Options: MiniMax, one other coding agent, none yet.)
3. Should a driver ever run unattended, or only when a person starts it?

## Done when (if option 2 is approved)
- A coverage table per agent, from each agent's real documentation, not assumed.
- One task runs through two agents with the same rules, and the gate passes on both results.
- A test for each rule the driver injects.
