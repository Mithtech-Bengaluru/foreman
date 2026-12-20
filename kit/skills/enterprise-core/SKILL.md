---
name: enterprise-core
description: Rules for business logic in any stack - multi-tenant SaaS, permissions, money, ledgers, posted documents, outbox, idempotency, offline sync, migrations, PII. Load together with the stack skill whenever a change touches business rules or data.
---

# enterprise-core

Set `Floor: money|permissions|production|contracts` on these tasks, and route ledgers, payments, tenancy/security and offline sync as `critical` (`node <kit>/scripts/route.mjs critical`).

## Rules
<!-- kit-rules:enterprise:start -->
- B01: Take the tenant from the logged-in session, never from the request.
- B02: Check permissions and record scope on the server, not only in the UI.
- B03: Store money and quantities as decimals or integer minor units. In Frappe, use Currency and Float fields with their precision, and round with `flt(value, precision)`. Do no money math in the UI.
- B04: Never edit a posted document. Make each correction a new document.
- B05: Write the document and its outbox row in one transaction.
- B06: Put idempotency keys on every command and webhook. Retry with backoff, then send failures to a dead-letter queue.
- B07: Version offline sync and test its conflict rules.
- B08: Keep migrations compatible with the previous release. Make every data change safe to run twice. Rehearse it on a copy of production data; ask before you make the copy (E28). Never rehearse on a protected site.
- B09: Mask personal data in logs. Mask secrets and personal data by field where the design allows it, not by patterns over free text.
- B10: Never run a database query inside a loop over records. Paginate every list endpoint.
- B12: Calculate Indian tax only with India Compliance, or with the `gst-india` tax provider at Medusa checkout. When Medusa connects to ERPNext, ERPNext owns invoices and statutory tax.
<!-- kit-rules:enterprise:end -->

## Gotchas (from lessons)
<!-- kit-lessons:enterprise:start -->
- Search: before you build and when something fails, search the 8 lessons by topic: `rg -i '<topic>' <kit>/skills/enterprise-core/reference.md`.
<!-- kit-lessons:enterprise:end -->
