# Requirements: foreman-rename
Owner request 2026-12-20: rename the kit's repo and folders from mithtech-kit / mithtech-claude-kit to `foreman` everywhere. Points confirmed in chat 2026-12-20.

| ID | Requirement |
|---|---|
| R01 | Remote repos renamed to `foreman`: Forgejo `mithtech/foreman`, GitHub `Mithtech-Bengaluru/foreman`, GitHub `suparikoli/foreman` (owner, in each web UI). |
| R02 | Both clones on this Mac point at the new remote addresses. |
| R03 | Live files use the new names: README, CLAUDE.md, STATUS.md, docs/using-the-kit.md, docs/cloud-sessions.md, app/README.md, plugin.json, maint/github-sync.sh. |
| R04 | install.mjs and clean-install.mjs default to `~/foreman`; repo addresses and the "ONE STEP FOR YOU" lines name `mithtech/foreman`. |
| R05 | The desktop app's updater URL names `suparikoli/foreman`. |
| R06 | Back-compat stays: an existing `~/mithtech-kit` clone is still found; migrate.mjs and `MITHTECH_*` stay. |
| R07 | The kit's own project is found under either folder name (inventory.mjs, foreman/app.js, lessons source). |
| R08 | `~/mithtech-kit` moves to `~/foreman`, with a symlink at the old path for one release; the installer runs again. |
| R09 | The coding folder CLAUDE.md names `~/foreman`. |
| R10 | Version 3.0.3: VERSION, plugin.json, CHANGELOG; a test for the new default folder and the old one. |
| R11 | Audit fixes: STATUS.md refreshed (old `/mithtech:tidy`, `clean-install.py`, 2.6.1 and 3.0 lines, about 30 lines); docs/programs/foreman/plan.md line 2 notes the rename. |
| R12 | After the push: `/Volumes/bay/Coding/mithtech-kit` moves to `/Volumes/bay/Coding/foreman`; written steps for the MacBook Air. |
