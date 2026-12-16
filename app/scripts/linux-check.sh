#!/usr/bin/env bash
# Runs inside a clean Debian container without Node: installs the .deb and checks that the app's own Node installs
# the kit and serves Foreman, and that the window program starts under a virtual screen.
#   docker run --rm --platform linux/amd64 -v <app/target/linux-out>:/out:ro -v <app/scripts>:/s:ro debian:bookworm bash /s/linux-check.sh
set -euo pipefail
apt-get update -qq
apt-get install -y -qq xvfb xauth dbus-x11 git procps /out/*.deb >/dev/null
command -v node && { echo "this container has Node; the check needs one without"; exit 1; }
export HOME=/tmp/home MITHTECH_NO_BACKGROUND=1 MITHTECH_SKILLS_BASE=/tmp/no-skills/
mkdir -p "$HOME"
res="/usr/lib/Mithtech Kit/kit"
mithtech-node --version
mithtech-node "$res/kit/install.mjs" --from-app --no-tools --coding-root "$HOME/Coding" | grep '^@kit'
test -f "$HOME/.mithtech/kit/kit/foreman.mjs"
(sleep 8) | mithtech-node "$HOME/.mithtech/kit/kit/foreman.mjs" --no-open --port 0 --exit-on-stdin-close
# the app itself: with the kit set as installed it starts Foreman in its window
mkdir -p "$HOME/.config/in.mithtech.kit"
printf '{"kit_path":"%s/.mithtech/kit"}' "$HOME" > "$HOME/.config/in.mithtech.kit/app.json"
timeout 90 dbus-launch xvfb-run -a mithtech-kit-app > /tmp/app.out 2>&1 &
sleep 60
pgrep -fa 'foreman.mjs' || { echo "FAIL the app did not start Foreman"; cat /tmp/app.out; find "$HOME" -name app.log -exec cat {} \;; exit 1; }
find "$HOME" -name app.log -exec cat {} \;
echo "linux check passed"
