# Requirements: kit-app
Confirmed by the owner 2026-12-15 ("Correct"). Route A first, then route B.

| ID | Requirement | G0 | Owner |
|---|---|---|---|
| KA-01 | One desktop app, Tauri 2, for macOS (arm64 and x64), Windows x64 and Linux x64 | new | `app/src-tauri` |
| KA-02 | Foreman opens in the app window; no browser, no key link for the user | extend: `kit/foreman.mjs` serves the page | `app/src-tauri` |
| KA-03 | Tray icon with the counts of "what needs me" and Open, Quit | extend: `kit/lib/programs.mjs` pending | `app/src-tauri` |
| KA-04 | The app carries the kit; first run installs it through `install.mjs`, or uses an existing kit folder | extend: `kit/install.mjs` | `app/src-tauri` |
| KA-05 | A pinned Node 22 runs the kit scripts; no separate Node install | new (sidecar) | `app/src-tauri` |
| KA-06 | Tauri updater with signed update files | extend: pattern from `mithtech-voigen` | `app/src-tauri` |
| KA-07 | Build scripts: macOS on this Mac, Linux in local Docker, Windows on a Windows computer; no GitHub Actions | new | `app/scripts` |
| KA-08 | `mithtech-hook` Rust binary replaces `guard.mjs`, `route-guard.mjs` and `session-start.mjs` | new | `app/crates/hook` |
| KA-09 | The binary reads the same `guard-rules.json`; every guard test runs against both until the Node hooks are removed | extend: `kit/tests/run.mjs` | `app/crates/kit-core` |
| KA-10 | Machines without the app keep working: a `mithtech-hook` shim runs the Node hooks | extend: `kit/install.mjs` | `kit/install.mjs` |
| KA-11 | Start time of the hook measured, Rust against Node | new | `app/crates/hook` |
| KA-12 | One install test each on macOS, Windows and Linux | new | person: next developer (owner, 2026-12-16) |
| KA-13 | Full rename: kit and app are one product, "Foreman" (plugin, skills, config, env vars, markers), with migration of old installs | extend: `kit/install.mjs` | unit rename |
| KA-14 | Clean install: remove the old kit's rules and instructions from a computer and install Foreman | extend: port of `clean-install.py` | unit rename |

Change request 2026-12-16 (owner): KA-13 and KA-14 added; the shell pauses until the rename lands (P17). The remote repo and the `~/mithtech-kit` folder keep their names for now.

Out: porting other scripts to Rust, phones, cloud sessions, app stores, MCP servers, signing certificates (follows the tag and signing decision).
