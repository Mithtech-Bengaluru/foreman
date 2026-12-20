# Lessons: Parallel work
- stack: parallel

## RG09
Write every grant in both the brief owns block and the units table. Make coordinator brief edits on the work branch before merging it into the unit branch. A worker's owned-file list comes from the brief's owns block. A grant written only in the units table never reaches the guard hook, so the guard blocks the worker.
- source: a Rust app
- added: 2026-11-28

## OG26
In Node, write a large answer to a pipe with process.stdout.write(text, () => process.exit(0)), never console.log then process.exit. The parent read only the first 64 KB and failed to parse the JSON.
- source: foreman
- added: 2026-12-15
