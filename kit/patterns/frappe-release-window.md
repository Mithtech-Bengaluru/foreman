# Pattern: Release window (Frappe)
Use when: A release changes a live site and needs maintenance mode or a migrate.
Size: M (one approval for the plan; rule B08 and E28 apply).

1. Rehearse on a copy of live data with the live apps and versions (FG32). Ask before you make the copy (E28). Record it with `sites.mjs adopt <site> --kind client`. Never rehearse on a protected site.
2. Check that the live ref is an ancestor of the release branch (FG31).
3. Render every public route on the migrated copy: home links, catalogue, product, cart (FG21).
4. Compare the live site config with the last rehearsal. Set test limits on the throwaway copy only (FG37).
5. Finish every manual step and upload before the window starts. Arm a server timer that rolls back and reopens without any session (OG07).
6. Run the whole window as one server-side script, from maintenance on to maintenance off (FG22).
7. Keep web processes stopped during the install and migrate (FG88). Start them after.
8. Check the live site after the window, then report what changed. Check public AI access again (FG25).
