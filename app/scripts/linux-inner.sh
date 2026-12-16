#!/usr/bin/env bash
# Runs inside the build container: the repo is read-only at /src, the bundles go to /out.
set -euo pipefail
mkdir -p /work
tar -C /src --exclude=./app/target --exclude=./app/src-tauri/binaries --exclude=./.git -cf - . | tar -C /work -xf -
cd /work
export APPIMAGE_EXTRACT_AND_RUN=1
# the pages' TonalDepth files were copied by build.mjs on the host
node -e 'import("/work/app/scripts/fetch-node.mjs").then((m) => m.fetchNode("x86_64-unknown-linux-gnu"))'
extra=()
[ -n "${TAURI_SIGNING_PRIVATE_KEY:-}" ] && extra=(--config '{"bundle":{"createUpdaterArtifacts":true}}')
cd app/src-tauri
build() { npx --yes @tauri-apps/cli@2.13.1 build --target x86_64-unknown-linux-gnu ${TAURI_BUILD_FLAGS:-} "${extra[@]}"; }
# Under x86 emulation (an ARM Mac) an AppImage tool does not start while its header carries the AppImage mark.
# Tauri downloads the tools on the first build, so clear the mark there and build once more.
unmark() { find /root/.cache/tauri -name '*.AppImage' 2>/dev/null | while read -r f; do printf '\0\0\0' | dd of="$f" bs=1 seek=8 conv=notrunc status=none; done || true; }
unmark
build || { unmark; build; }
b=/work/app/target/x86_64-unknown-linux-gnu/release/bundle
find "$b" -maxdepth 2 -type f \( -name '*.AppImage' -o -name '*.deb' -o -name '*.sig' \) -exec cp {} /out/ \;
ls -l /out
