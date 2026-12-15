---
name: nextjs-js
description: Rules for Next.js, Payload CMS and other JavaScript or TypeScript sites and apps. Use for any change in a web frontend, CMS or marketing site.
---

# nextjs-js

## Before building
1. Grep the index (`.claude/index/web.txt`: packages, routes, components), then apply rule E01.
2. Check `package.json` scripts for the gate (lint, typecheck, test, format).

## Rules
<!-- kit-rules:nextjs:start -->
- N03: Before every pull request, run lint, typecheck and format, and pass the project's accessibility and performance checks.
- N04: Change no URL on CMS and marketing sites. Keep the SEO checks passing.
<!-- kit-rules:nextjs:end -->

## Gotchas (from lessons)
<!-- kit-lessons:nextjs:start -->
- Search: before you build and when something fails, search the 36 lessons by topic: `rg -i '<topic>' <kit>/skills/nextjs-js/reference.md`.
<!-- kit-lessons:nextjs:end -->
