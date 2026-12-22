# Data and secrets
- group: data
- skill: none
- purpose: How Claude protects real data, backups and passwords.

## E08
Deploy without asking only when the project's SSH key is in its folder and `gate.mjs` passed on this commit with no uncommitted changes. A push still needs the E07 yes. Get approval before every production data change.
- title: Know when a deploy needs a yes
- why: The owner wants finished, tested work on the server without a prompt. You cannot take back a data change.
- check: guard (deploy gate; ask)

## E28
Back up before you migrate real data; local dev, test and scratch databases need none. Never touch a protected site. Never copy, drop or restore a database unasked, except those `sites.mjs` made.
- title: Back up first and leave protected sites alone
- why: A migration without a backup, or a test run on real books, cannot be undone.
- check: guard (protected sites, dev sites only, drop/restore ask)

## E10
Take secrets from environment variables; keep them out of git, images, logs and shared files. Never read or edit .env, key, credential or site config files.
- title: Keep secrets out of everything
- why: You must rotate a secret that enters a transcript, a log or git.
- check: guard; settings deny

## E35
Test logins and local passwords are 123qwe456; never on production or real data. Create local users and log in yourself.
- title: Use one password for local tests only
- why: The owner signs in to test sites by hand, often on a phone; one known value removes the need to ask.
