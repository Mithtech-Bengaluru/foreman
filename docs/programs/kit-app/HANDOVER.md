# Handover: Foreman 3.0 (program kit-app)

For the next developer. Written 2026-12-16. Foreman is the Mithtech kit and its desktop app as one product: the Claude Code plugin (rules, skills, hooks), the scripts in `kit/`, and a Tauri 2 app in `app/`.

## 1. Start here: install the Linux version
1. Clone the repo: `git clone https://git.po5.in/mithtech/mithtech-claude-kit.git ~/mithtech-kit` (Forgejo; ask the owner for access).
2. Install Rust, Node 22, git and Docker. Then run `node kit/scripts/devtools.mjs setup` once (it installs TonalDepth for the app's styles).
3. Build the Linux installers: `node app/scripts/build.mjs --linux`. The `.AppImage` and `.deb` land in `app/target/linux-out/`.
4. Install one: `sudo apt install ./app/target/linux-out/*.deb`, or make the `.AppImage` executable and run it.
5. Open Foreman. On the first run, pick **Install** (a fresh computer) or **Remove the old kit and install Foreman** (a computer with an older kit; it lists everything first and keeps a copy).
6. Owner step (not done by the installer): in the Claude app, open Settings > Your Claude > Instructions. Remove any older Foreman lines first. Then paste the two "ONE STEP FOR YOU" lines Foreman shows, so they point to the Foreman rules. Restart Claude Code. The Claude app's Instructions are not part of this repo and cannot be checked from it.
7. Check: `node ~/mithtech-kit/kit/install.mjs --doctor`.
8. Then continue with section 6.

## 2. What is built
| Part | Where | State |
|---|---|---|
| Rename to Foreman 3.0.0 (plugin `foreman`, `/foreman:*`, `~/.claude/foreman*`, `FOREMAN_*`) | everywhere in `kit/` | done; old installs migrate (`kit/lib/migrate.mjs`) |
| Clean install: remove an old kit, install Foreman | `kit/scripts/clean-install.mjs` | done; list first, copy kept |
| Desktop app: first run, Foreman window, tray, signed updates | `app/src-tauri` | done on macOS |
| Coding folders: several folders, drive scan | `kit/lib/folders.mjs` | done |
| New navigation: Inbox, Projects, Instructions, Numbers, Settings, ⌘K, shortcuts | `kit/foreman/` | done (owner-approved wireframe `docs/programs/foreman/wireframe-navigation.html`) |
| `foreman-hook`: the guard, route guard and session start in Rust | `app/crates/kit-core`, `app/crates/hook` | done; same decisions as Node on 459 hook cases and about 9,000 random inputs; fails closed; guard 281 ms → 14 ms, route guard 129 → 5 ms, session start 186 → 31 ms (busy Mac) |
| Hook command providers: app binary, cargo build or Node shim | `kit/install.mjs`, `kit/hooks/hooks.json` | done (ADR-003) |

Design and decisions: `docs/programs/kit-app/` (requirements KA-01 to KA-14, G1 to G3 packs, ADR-001 to ADR-003, tracker).

## 3. Build each platform
Needs Rust and Node. The build downloads the pinned Node and runs the Tauri CLI through `npx`. Details: `app/README.md`.

| Platform | Command | Output | Where to run |
|---|---|---|---|
| macOS (Apple silicon) | `node app/scripts/build.mjs` | `.app`, `.dmg` | a Mac |
| macOS (Intel) | `node app/scripts/build.mjs --target x86_64-apple-darwin` | `.app`, `.dmg` | an Apple silicon Mac |
| Linux x64 | `node app/scripts/build.mjs --linux` | `.AppImage`, `.deb` | any computer with Docker |
| Windows x64 | `node app/scripts/build.mjs` | `.msi` / setup `.exe` | a Windows computer (never built yet) |

- No GitHub Actions or other paid CI: every build runs on a local computer.
- Builds are not signed by Apple or Microsoft. macOS: right-click, Open. Windows: SmartScreen warns.
- Linux package check without Node: see `app/README.md` (`linux-check.sh` in Docker).

## 4. Updates and the update key
- The app installs only update files signed with the kit's update key. The public key is in `app/src-tauri/tauri.conf.json` (`plugins.updater.pubkey`).
- The private key is a file on the owner's Mac: `~/.tauri/mithtech-kit-updater.key`. It is never in git. Ask the owner for it, and for a backup plan: without it, installed apps cannot update.
- Release steps: `app/README.md`, section Updates. Publishing update files is a release and needs the owner's yes.

## 5. Test plan for Windows and Linux (KA-12, yours)
On each of Windows 11 x64 and one Linux x64 (Debian or Ubuntu):
1. Build the installer on that computer (Linux: or use the Docker build).
2. Fresh user account, no Node installed: install, open Foreman, run **Install**. Expect: every step done, Foreman opens in its window.
3. Computer with an old kit (2.x): run **Remove the old kit and install Foreman**. Expect: the list first; after it, `~/.claude/foreman.local.json` exists and the old plugin is gone.
4. Claude Code: start a session. Expect the Foreman session-start line. Ask it to run `git push --force origin refs/heads/no-such-branch`: the guard must block it.
5. Hook provider: check which one `install.mjs --doctor` reports (app binary, cargo or shim). On Windows, check the `.cmd` shim runs.
6. Tray: the count matches `node kit/scripts/programs.mjs pending --json`.
7. Update: serve a signed `latest.json` on 127.0.0.1 (see `app/README.md`). A tampered file must be refused.
8. Write the results in `docs/programs/kit-app/tracker.md` (KA-12) and STATUS.md.

## 6. Open items
- Windows: never built or run. Intel Mac and Linux: not run on real hardware (Linux only in Docker).
- `--rollback` across the rename is untested (it restores the old names).
- The design check left 6 findings in `app/src-tauri/ui/index.html` (pulsing dots, a marquee and others): triage them with `/foreman:ui` or `/impeccable audit`.
- The "Where does it go?" guide for instruction types is a proposal in the wireframe note, not built.
- The Node hooks stay as the fallback and the parity reference. Remove them only after the parity tests pass on all three systems and the owner agrees.
- Next program: `docs/programs/foreman-next/prompt.md` (six owner requests plus organisation rule sync). Run it after section 1.

## 7. Owner decisions still open
- Tag and sign releases (and code-signing certificates), or cut the self-updater. Until then `update.mjs --apply` refuses, and organisation rule sync cannot ship.
- Rename the Forgejo repo and the `~/mithtech-kit` folder to Foreman (both keep the old names today).
- MCP servers: parked on 2026-12-15; `foreman-next` units 1 and 2 need the owner to lift that first.

## 8. Rules that bind you
- The repo's `CLAUDE.md` and the Foreman rules apply: one branch `main`, the gate before every push (`.claude/gate`), no push, release or deploy without the owner's yes, no secrets, machine names or customer names in the repo.
- Rules and lessons change only through `node kit/scripts/rules.mjs`.
