# Tracker: kit-app
| Req ID | Brief | Owner | Test | Status |
|---|---|---|---|---|
| KA-01 | shell | session | macOS and Linux builds produce installers | done (macOS, Linux in Docker; Windows untested) |
| KA-02 | shell | session | app opens Foreman in its window; foreman port 0 test | done |
| KA-03 | shell | session | programs.mjs --json test; tray counts by hand | done |
| KA-04 | shell | session | install.mjs --from-app test in a sandbox home | done |
| KA-05 | shell | session | app runs on a computer without Node (Linux Docker) | done |
| KA-06 | shell | session | updater rejects an unsigned latest.json | done |
| KA-07 | shell | session | build.mjs mac and linux | done |
| KA-08 | hook | session | hook binary answers the three hook events | done |
| KA-09 | hook | session | every guard case gives the same result in Node and Rust | done |
| KA-10 | hook | session | install.mjs picks binary, cargo or shim (sandbox test) | done |
| KA-11 | hook | session | start time table, Rust against Node | done |
| KA-12 | install-tests | person: next developer | install on Windows and Linux, from HANDOVER.md | handed over |
| KA-13 | rename | session | migration test with an old install in a sandbox home | done |
| KA-14 | rename | session | clean-install dry run and apply in a sandbox home | done |
