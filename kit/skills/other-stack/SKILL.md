---
name: other-stack
description: Rules for Go, Flutter, Python, Tally TDL, Docker/k3s and any stack without its own skill. Use when the project is not Frappe, Medusa, Next.js/JS or Rust.
---

# other-stack

## Before building
1. Check the gate and read the docs (rule O01; route `unfamiliar`).
2. Grep the index (`.claude/index/other.txt`) and the catalogue first.

## Gate
- While working: `node <kit>/scripts/test-changed.mjs` (pytest). The gate runs once, before the push.
- `node <kit>/scripts/gate.mjs` works it out for Go, Flutter and Python with pytest. A repo's own gate must include the stack's official linter.

## Rules
<!-- kit-rules:other:start -->
- O01: If the project names no gate, run `gate.mjs` and check the gate it works out. Offer to save it with `--init`. Read the official docs before you use an unfamiliar API.
<!-- kit-rules:other:end -->

## Gotchas (from lessons)
<!-- kit-lessons:other:start -->
- Search: before you build and when something fails, search the 26 lessons by topic: `rg -i '<topic>' <kit>/skills/other-stack/reference.md`.
<!-- kit-lessons:other:end -->
