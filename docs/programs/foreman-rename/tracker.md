# Tracker: foreman-rename

## Requirement status
| Req ID | Requirement (one line) | Module | Brief | Owner | Test | Status |
|---|---|---|---|---|---|---|
| R01 | Remote repos renamed | rename | rename | owner | git ls-remote new URLs | planned |
| R02 | Clone remotes updated | rename | rename | session | git remote -v | planned |
| R03 | Live files renamed | rename | rename | session | git grep | merged |
| R04 | Installer default ~/foreman | rename | rename | session | run.mjs test | merged |
| R05 | Updater URL | rename | rename | session | cargo check | merged |
| R06 | Back-compat kept | rename | rename | session | run.mjs test | merged |
| R07 | Kit project under both names | rename | rename | session | run.mjs test | merged |
| R08 | Home folder moved | rename | rename | session | install.mjs --doctor | planned |
| R09 | Coding CLAUDE.md path | rename | rename | session | grep | merged |
| R10 | 3.0.3 and test | rename | rename | session | gate | merged |
| R11 | STATUS and plan notes | rename | rename | session | tidy.mjs rules | merged |
| R12 | Session folder moved, Air steps | rename | rename | session | ls | planned |
