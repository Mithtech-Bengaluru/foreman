# ADR-002: the library travels through Foreman's git repo, on a data branch
- Status: proposed (changed by the review of 2026-12-23; owner decisions D2 and D3)
- Home: the branch `features` of the Foreman repo, `<stack>/<id>.json`, one file per feature, plus `stacks.json`. Not `main`.
- Why not `main`: `main` is copied to a public place, and it often holds kit work that is not released. A card accept on `main` would publish both.
- In: `features.mjs publish` checks a card and saves a pointer on that computer. `send` pushes it to the branch `features-inbox` when the user says so. The owner accepts it with `features.mjs accept`, which reads single files, never merges a branch, and pushes only `features`.
- Not through `contribute.mjs` and `maintain.mjs`: that path merges the whole `inbox` branch into `main` and makes a kit release.
- Out: the daily skill sync job also fetches `features`, at most once a day, and rebuilds `~/.claude/foreman/features/`. It reads data only and runs no code from it. Each card is checked again on read.
- This differs from today: skills follow `main` only when `skillsFromMain` is set. The feature list is fetched by default. `featuresSync: false` in the local config turns it off.
- Not chosen: a server or database (hosting, logins, a point of failure). A new private repo (safest for privacy, but one more repo and one more access list on every computer); it is the fallback if the public copy cannot leave a branch out.
