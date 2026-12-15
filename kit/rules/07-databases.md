# Production and data
- group: databases
- skill: none

## E08
Deploy without asking only when the project's SSH key is in the project folder and the gate has a fresh pass on the current commit (`node <kit>/scripts/gate.mjs`); the guard checks both and asks otherwise. Get explicit approval before every production data change.
- why: The owner wants finished, tested work on the server without a prompt; data changes cannot be taken back.
- check: guard (deploy gate; ask)

## E28
Back up before every migration (the guard asks when no backup is under 30 minutes old). Never touch a protected site (real data; `protectedSites` in the guard rules and the local config). Never copy, drop or restore a database without asking.
- why: A migration without a backup, or a test run on real books, cannot be undone.
- check: guard (protected sites, backup age, drop/restore ask)
