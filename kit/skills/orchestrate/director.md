# Director: three or more programs at once

The director is the session the user talks to about all programs. It never plans a program itself. Rules P07, P08 and P15 are in `reference.md`.

- Start: route each program (`route.mjs architecture`), start one coordinator session that runs the orchestrate skill (`ORCHESTRATE <request>` or `ORCHESTRATE resume <slug>`), and register it: `node <kit>/scripts/programs.mjs register <slug> --repo <path> --site <its own test site> --coordinator <session id>`.
- Shared resources: before any program starts building, claim each shared site, stack, design system, production site or shared contract for one program (`programs.mjs claim`). Another program that needs a change there asks that program's coordinator through the director.
- Approvals: `node <kit>/scripts/programs.mjs pending` lists every waiting gate and question. Send each answer to the coordinator that owns it. A push, publish or merge to main needs the user's yes typed in that coordinator's own chat (E07).
- Health: run `health.mjs` before each start and after each unit ends (P12). At pause, tell each coordinator which sessions to stop, in the P12 order.
- If the app turns a coordinator's session start into a proposal card, the coordinator starts its units headless and keeps visible sessions for units that need the user.
- End: after the last unit merges and consolidate has run, mark the program done (`programs.mjs done <slug>`) to free its resources.
