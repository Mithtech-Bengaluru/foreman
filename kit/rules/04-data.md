# Data and secrets
- group: data
- skill: none

## E08
Deploy without asking only when the project's SSH key is in its folder and `gate.mjs` passed on this commit. A push still needs the E07 yes. Get approval before every production data change.
- why: The owner wants finished, tested work on the server without a prompt. You cannot take back a data change.
- check: guard (deploy gate; ask)

## E28
Back up before you migrate anything but a local development database. Never touch a protected site (real data). Never copy, drop or restore a database without asking.
- why: A migration without a backup, or a test run on real books, cannot be undone.
- check: guard (protected sites, dev sites only, drop/restore ask)

## E10
Take secrets from environment variables; keep them out of git, images, logs and shared files. Never read .env, key, credential or site config files.
- why: You must rotate a secret that enters a transcript, a log or git.
- check: guard; settings deny

## E35
Test logins and local passwords are 123qwe456; never on production or real data.
- why: The owner signs in to test sites by hand, often on a phone; one known value removes the need to ask.
