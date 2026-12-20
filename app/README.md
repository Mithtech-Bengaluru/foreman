# Foreman desktop app

A thin Tauri 2 shell around the kit. It installs the kit, shows Foreman in its window and counts what waits for you in the tray.
Approved design: `../docs/programs/kit-app/modules/shell/`.

## Parts
- `src-tauri/`: the shell (windows, tray, first run, updates). The kit's logic stays in `kit/`.
- The app bundles `kit/` and a pinned Node 22 (`foreman-node`). Claude Code hooks still need `node` on the computer.
- The build copies TonalDepth's published styles from the installed package into the app. The app's pages and Foreman use them.
- The first run calls `kit/install.mjs --from-app`. A kit git clone (`kitPath`, `~/foreman`, or `~/mithtech-kit` from before 3.0.3) wins; else the app keeps its copy in `~/.foreman/kit`.
- Foreman's Settings, App page sets the tray and "keep running"; only the Foreman window may call those four commands.
- Settings: `app.json` in the app's config folder (`tray`, window size, kit path). Log: `app.log` in the app's log folder ("Show log").

- "Remove the old kit and install Foreman" on the first run lists what `kit/scripts/clean-install.mjs` would do, then does it. It needs git and access to the kit's repo.

- Coding folders: several of them, added with the system's picker or found by a scan of every local drive (`kit/lib/folders.mjs`). After a scan, new projects are added once a day; a removed folder stays removed.

## Build
Needs Rust and Node; the script downloads the pinned Node and runs the Tauri CLI through `npx`. TonalDepth must be installed (`node kit/scripts/devtools.mjs setup`).

```bash
node app/scripts/build.mjs                                  # this computer: macOS .app and .dmg, or Windows installer
node app/scripts/build.mjs --target x86_64-apple-darwin     # Intel Mac, on an Apple silicon Mac
node app/scripts/build.mjs --linux                          # Linux x64 .AppImage and .deb in local Docker
```

Check the Linux package in a container without Node:

```bash
docker run --rm --platform linux/amd64 -v "$PWD/app/target/linux-out:/out:ro" -v "$PWD/app/scripts:/s:ro" debian:bookworm bash /s/linux-check.sh
```

The builds are not signed by Apple or Microsoft. macOS: right-click the app, then Open.

## Updates
The app installs only update files signed with the kit's update key. Without a public key in the config, the app says that updates are not set up.

1. The private key is `~/.tauri/mithtech-kit-updater.key` on the owner's Mac (no password). Back it up: without it, installed apps cannot update. Never commit it.
2. Its public key is in `tauri.conf.json`, `plugins.updater.pubkey`.
3. Build with `TAURI_SIGNING_PRIVATE_KEY` set to the key's content and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` set to an empty value. The bundles then get `.sig` files.
4. `node app/scripts/latest-json.mjs <base download URL>` puts `latest.json` and the signed files in `app/target/release-files/`.
5. Publishing the files and `latest.json` is a release. It needs the owner's yes. The app reads the address in `FOREMAN_UPDATE_URL` at build time; the default is the latest release of the public GitHub copy.

## Tests
In a fresh checkout, build once first (`--app-only` is enough): the Rust build needs the Node sidecar and TonalDepth.

```bash
cargo test --manifest-path app/src-tauri/Cargo.toml
node kit/tests/run.mjs
```
