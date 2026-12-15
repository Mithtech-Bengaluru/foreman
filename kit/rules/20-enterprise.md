# Business software (all stacks)
- group: enterprise
- skill: enterprise-core

## B01
Take the tenant from the logged-in session, never from the request.

## B02
Check permissions and record scope on the server, not only in the UI.

## B03
Never use floats for money or quantities. Do no money math in the UI.

## B04
Never edit a posted document. Make each correction a new document.

## B05
Write the document and its outbox row in one transaction.

## B06
Put idempotency keys on every command and webhook. Retry with backoff, then send failures to a dead-letter queue.

## B07
Version offline sync and test its conflict rules.

## B08
Keep migrations compatible with the previous release. Make every data change safe to run twice. Rehearse it on a copy of production data; ask before you make the copy (E28). Never rehearse on a protected site.

## B09
Mask personal data in logs.

## B10
Never run a database query inside a loop over records. Paginate every list endpoint.

## B12
Calculate Indian tax only with India Compliance. When Medusa connects to ERPNext, ERPNext owns invoices and tax; Medusa never recalculates statutory tax.

## B13
Mask secrets and personal data by field where the design allows it, not by patterns over free text.
- why: Pattern masking of free text looped and reopened old leaks.
