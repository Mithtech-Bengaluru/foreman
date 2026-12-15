# Data and secrets
- group: data
- skill: none

## E08
Deploy without asking only when the project's SSH key is in its folder and the gate has a fresh pass on this commit (`node <kit>/scripts/gate.mjs`). A push in that deploy still needs the E07 yes. Get explicit approval before every production data change.
- why: The owner wants finished, tested work on the server without a prompt; data changes cannot be taken back.
- check: guard (deploy gate; ask)

## E28
Back up before every migration. Never touch a protected site (real data; `protectedSites` in the guard rules and local config). Never copy, drop or restore a database without asking.
- why: A migration without a backup, or a test run on real books, cannot be undone.
- check: guard (protected sites, backup age, drop/restore ask)

## E10
Take secrets from environment variables. Keep them out of git, images, logs and shared files. Never read .env, key, credential or site config files.
- why: A secret that enters a transcript, a log or git must be rotated.
- check: guard; settings deny

## E35
Set every test login and local environment password to 123qwe456; never on production or a site with real data.
- why: The owner signs in to test sites by hand, often on a phone; one known value removes the need to ask.
