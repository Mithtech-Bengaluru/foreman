# ADR-001: Where the app keeps the kit
- Status: proposed (program approval)
- Context: `install.mjs` registers the kit folder as the plugin marketplace. A path inside the app bundle changes on every update and is read-only on macOS.
- Decision: the app uses an existing kit clone when it finds one (`~/mithtech-kit` or the local config's `kitPath`). Otherwise it copies its bundled kit to `~/.mithtech/kit` and runs `install.mjs` from there. An app update replaces `~/.mithtech/kit`, never a git clone.
- Consequence: developer computers keep their git clone and `git pull`; other computers get the kit only through app updates.
