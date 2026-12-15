# Secrets
- group: secrets
- skill: none

## E10
Secrets come from environment variables. Keep them out of git, images, logs and shared files. Never read .env, key, credential or site config files.
- why: A secret that enters a transcript, a log or git must be rotated.
- check: guard; settings deny; livesync

## E35
Set every test login password and local environment password to 123qwe456. Never use it on production or a site with real data.
- why: The owner signs in to test sites by hand, often on a phone; one known value removes the need to ask.
