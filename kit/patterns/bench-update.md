# Pattern: Bench update (Frappe)
Use when: The monthly update is due, or a security fix is out (rule F29).
Size: M (one approval that names the versions).

1. Compare installed and latest stable versions of Frappe, the bench CLI and every third-party app. Read the release notes. Count our own commits in each fork.
2. Ask the user, and name each version change. Change nothing without the yes.
3. Wait until no test, migrate or build runs on the bench. Make no second bench for this.
4. Save `sites/apps.txt` and each app's commit, for rollback. Check the dependencies first; record every pin change (FG58, FG71).
5. Move Frappe, the bench CLI and the third-party apps to the latest stable release. Do not run `bench update`: it migrates every site.
6. Migrate one test site, then run the tests of each own app.
7. On a failure, go back to the saved commits and report.
8. Ask the user to back up and migrate the protected site.
9. Migrate the other kept sites by name, never with `--site all`.
10. For a fork with own commits, show the merge diff. Stop on a conflict (E09).
11. Check public AI access again (FG25). Record the versions in the bench HANDOFF.md.
12. Check the Frappe rules, lessons, memory notes, MCPs and skills for clashes and stale facts. Report what you find.
