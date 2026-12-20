# Business software (all stacks)
- group: enterprise
- skill: enterprise-core
- purpose: How Claude handles money, permissions and personal data.

## B01
Take the tenant from the logged-in session, never from the request.
- title: Take the tenant from the login

## B02
Check permissions and record scope on the server, not only in the UI.
- title: Check permission on the server

## B03
Store money and quantities as decimals or integer minor units. In Frappe, use Currency and Float fields with their precision, and round with `flt(value, precision)`. Do no money math in the UI.
- title: Calculate money exactly

## B04
Never edit a posted document. Make each correction a new document.
- title: Correct a posted document with a new one

## B05
Write the document and its outbox row in one transaction.
- title: Save a document and its message together

## B06
Put idempotency keys on every command and webhook. Retry with backoff, then send failures to a dead-letter queue.
- title: Make repeats harmless

## B07
Version offline sync and test its conflict rules.
- title: Plan for offline conflicts

## B08
Keep migrations compatible with the previous release. Make every data change safe to run twice. Rehearse it on a copy of production data; ask before you make the copy (E28). Never rehearse on a protected site.
- title: Make data changes safe to repeat

## B09
Mask personal data in logs. Mask secrets and personal data by field where the design allows it, not by patterns over free text.
- title: Hide personal data in logs

## B10
Never run a database query inside a loop over records. Paginate every list endpoint.
- title: Keep lists and queries fast

## B12
Calculate Indian tax only with India Compliance, or with the `gst-india` tax provider at Medusa checkout. When Medusa connects to ERPNext, ERPNext owns invoices and statutory tax.
- title: Leave Indian tax to its owner
