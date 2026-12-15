---
name: other-stack
description: Rules for Go, Flutter, Python, Tally TDL, Docker/k3s and any stack without its own skill. Use when the project is not Frappe, Medusa, Next.js/JS or Rust.
---

# other-stack

## Before building
1. Check the gate and read the docs (rule O01; route `unfamiliar`).
2. Grep the index (`.claude/index/other.txt`) and the catalogue first.

## Common gates (verify in the project)
- Go: `go vet ./...`, `go test ./...`. Flutter: `flutter analyze`, `flutter test`. Python: `ruff check`, `pytest`.

## Rules
<!-- kit-rules:other:start -->
- O01: `gate.mjs` works out a gate when the project names none; check it, then offer to save it with `--init`. Follow the stack's official linters, and read the official docs before you use an unfamiliar API.
<!-- kit-rules:other:end -->

## Gotchas (from lessons)
<!-- kit-lessons:other:start -->
- Search: before you build and when something fails, search the 25 lessons by topic: `rg -i '<topic>' <kit>/skills/other-stack/reference.md`.
<!-- kit-lessons:other:end -->
