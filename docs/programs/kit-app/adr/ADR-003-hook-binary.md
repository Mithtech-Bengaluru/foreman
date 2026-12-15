# ADR-003: One hook command, three providers
- Status: proposed (program approval)
- Context: the plugin's `hooks.json` is a tracked file, the same on every computer. It cannot point at a binary on some computers and at Node on others.
- Decision: `hooks.json` calls `mithtech-hook <guard|route-guard|session-start>`. `install.mjs` makes sure that command exists: the app's binary when the app is installed; a `cargo build` when Cargo is present; otherwise a shim (`.cmd` on Windows) that runs the Node hook.
- Consequence: every computer runs the same hook command. The Node hooks stay as the shim target and the parity reference until the owner removes them.
