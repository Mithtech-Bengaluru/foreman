# Pass 2: agents, patterns, templates, docs

Checked: every script, flag, path and rule id named was run or read. `route.mjs --check` and `ste.mjs` pass on these files except the README lines noted.

## Agents
- architect.md: OK. No change.
- checker.md: OK. `dupcheck.mjs --base`, `slot.mjs run --label`, `contribute.mjs lesson` flags all exist.
- indexer.md: OK. `index.mjs --catalog`, `--site` and `contribute.mjs catalog --file` exist.
- light.md: fixed. It had no Write or Edit tool but claimed edit rights on index and status.md. Now: edit no file; only `index.mjs` writes.
- worker.md: OK. Two words changed ("If", comma). `.claude/owns.txt` and `questions.md` match `worker.mjs` and the guard.

## Patterns
- customer-print-format, field-on-standard-master, frappe-release-window, medusa-admin-widget, medusa-link-core-model, new-setting, package-site-customisations, rename-across-apps, report-on-existing-data, scheduled-job, webhook-in-out: OK. Rule ids (FG53, FG32, FG31, FG21, FG37, OG07, FG22, FG88, B08, E28, P17, F21) all resolve and say what the pattern says. `ast-grep` and `driftcheck.mjs` exist.
- marketing-content-tracking.md: fixed. Removed the project name `mithtech-marketing` and "Lead Tracker site".

## Templates
- CLAUDE.frappe/generic/medusa/rust/web.md: OK. `{{KIT_BLOCK}}` is filled by `install.mjs`; other placeholders are filled by the session that sets up the project. Dead section: "Generic vs customer apps" in web, rust, generic is thin but kept (install and the orchestrate skill read the heading layout).
- STATUS.md, approvals.md (written by `review.mjs`), tracker.md, pack.md, brief.md, wireframe.html: OK. `brief.md` cites F28 (exists) and E37.
- global-CLAUDE.md: generated; not touched.

## Docs
- CLAUDE.md (repo): OK. Gate line matches `.claude/gate`.
- README.md: fixed "No cap on parallel sessions (`maxParallel` 0)": the default is 3 (`worker.mjs`, `install.mjs`). Fixed "your Mac". Three bullets still exceed the STE word limits (Many programs, Heavy jobs, Layout); left, as a split changes layout.
- docs/using-the-kit.md: fixed version "3.0.0" to "3.0" (it was stale at 3.0.9); "No 2.x release has a tag" to "2.x or 3.x" (STATUS.md); added the `suggest` skill to the skills table. Settings table, commands and gate flags verified.

## Owner items
1. README.md and docs/using-the-kit.md hold the Forgejo host and a GitHub URL, while README Security says no hostnames in this repo. Move the clone URLs to the local config or accept them as the one exception.
2. The `tidy` and `suggest` skills are user-only; confirm the guide may list them (done).
3. STATUS.md says `programs.mjs pending` is only a script idea; it exists. Fix in STATUS.md (not mine).
4. `ste.mjs` does not read agent files; add them to its default list if wanted (scripts: not mine).
5. The guide section 12 says lessons "name the project"; `contribute.mjs` stores `--project`, but the decision of 2026-12-20 says lesson sources name stacks. Rules/lessons owner to align.
