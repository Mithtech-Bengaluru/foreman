# Planning for size-L work (loaded only for L tasks)

Write one `plan.md` from `<kit>/templates/plan.md`, 1,000 words or fewer. Add a file only when this page asks for it. A note or brief has 600 words or fewer. The review page and `programs.mjs next` report longer files; they block nothing.

## 1. Reuse (route `intake`, haiku/medium)
- Read `.claude/index/` (run `node <kit>/index.mjs` first if it is missing or stale) and `<kit>/../catalog/`.
- Fill the requirement table. `Where` is the path or stack that holds the work. `Reuse` is `use`, `extend` or `new`. `Features` may name several ids. `new` needs a reason.
- Audit the code of each reuse candidate read-only before you mark it. Marks from documents alone run too high. Then apply rule E01.
- Take a second look the other way: go through the list by feature, and ask which requirements need it.

## 2. Architecture note (route `architecture`, opus/high; `modules/<m>/G1.md`)
Only for new data or a shared contract. Template: `pack.md`. It holds the entities (reused, extended or new, each with one owner), the placement, the flows between apps, and key decisions as `adr/ADR-NNN-<title>.md`.

## 3. Wireframe (route `orchestrator`, sonnet/medium; `modules/<m>/G2.html`)
Only for a module with new or changed screens. A swap to TonalDepth parts needs none (U01). Never write a file that says "no screens".
- One low-fidelity greyscale wireframe per page, all pages of a module in one static HTML file (`wireframe.html`).
- Write its steps, functions, fields, roles and permissions on each wireframe (rule U01). Add the errors, the empty and loading states, and the data it reads or writes.
- Check: balanced tags, known requirement IDs, and the minimum width of each main area in both themes.

## 4. Units, tracker and briefs
- At most 2 waves (P16), data model and contracts first. The unit table in `plan.md` replaces a G3 file per module.
- List the TonalDepth parts needed, and send the list to the TonalDepth session at program start.
- Write one brief per unit with a token estimate. The tracker maps every requirement ID to a brief, an owner (session or person) and a test.
- Name every note and wireframe in `plan.md`. The review page asks for a listed file that is missing.

## Approval
See orchestrate section 2. Put progress in `tracker.md`: an edit of `plan.md` re-opens its approval. Programs that started with G1, G2 and G3 files keep them.

## TOGAF ADM mapping
The table is in `togaf.md` in this skill folder. The catalogue is the architecture repository: the generic framith_ and mithusa- apps are the reusable building blocks.
