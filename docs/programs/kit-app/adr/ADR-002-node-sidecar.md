# ADR-002: Node 22 as a sidecar
- Status: proposed (program approval)
- Context: about 590 KB of kit scripts run on Node. Route C (a full port) costs 4M to 8M tokens.
- Decision: the app bundles a pinned Node 22 LTS binary per target (Tauri `externalBin`). The app starts `foreman.mjs --no-open --port 0` with it and loads the printed address in its window.
- Consequence: the installer grows by about 40 MB per platform. Node updates come with app updates. Claude Code hooks still call `node` until route B lands.
