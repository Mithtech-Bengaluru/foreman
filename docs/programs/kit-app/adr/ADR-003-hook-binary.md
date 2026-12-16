# ADR-003: One hook command, three providers
- Status: accepted (program approval 2026-12-16; updated after the hook unit)
- Context: the plugin's `hooks.json` is a tracked file, the same on every computer. It cannot point at a binary on some computers and at Node on others.
- Decision: `hooks.json` runs one bash command per hook. It calls `foreman-hook <guard|route-guard|session-start>` by its absolute path in `~/.claude/foreman/bin` when that file exists, and falls back to the Node hook otherwise. `install.mjs` puts the binary there: the app's bundled binary when the app is installed, or a `cargo build` when Cargo is present. Without either, the Node hooks run as before.
- Fail closed: when the binary cannot decide (a crash, input it cannot parse, rules older than the kit) and no Node is found, it asks; it never allows what Node would deny.
- Consequence: every computer runs the same hook command. The Node hooks stay as the fallback and the parity reference until the owner removes them. Windows runs the bash command through Git Bash; it is untested (handover).
- Dependency approved by the owner 2026-12-16: `fancy-regex` (the guard rules use lookarounds that the `regex` crate lacks).
