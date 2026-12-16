# Builds the Linux app (x64). Debian 12: the AppImage runs on systems with glibc 2.36 or newer.
FROM rust:1-bookworm
RUN apt-get update && apt-get install -y --no-install-recommends \
    libwebkit2gtk-4.1-dev libgtk-3-dev libayatana-appindicator3-dev librsvg2-dev patchelf file xdg-utils ca-certificates curl xz-utils
RUN curl -fsSL https://deb.nodesource.com/setup_22.x | bash - && apt-get install -y nodejs
