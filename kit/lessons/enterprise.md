# Lessons: Business software (all stacks)
- stack: enterprise

## EG01
Read a payout balance as of the run date, or block overlapping runs. Test out-of-order periods; mixed dates once paid one balance twice.
- source: inbox
- added: 2026-11-17

## EG02
Cap the text length before PII regexes, and keep dates out of the phone pattern. Test date-plus-phone strings; long text made the email pattern quadratic.
- source: inbox
- added: 2026-11-17

## EG04
Start local test servers with an allow-list of env vars, such as the database URL and app secret. A full env file can reach real ERP, push and mail services.
- source: inbox
- added: 2026-11-17

## EG05
Read how the client resends rows before you refuse or defer, and test one document per push. A server rule tying a synced row to its document must handle the row arriving first, or the row is lost or loops.
- source: enterprise
- added: 2026-12-02

## EG06
Test a parent delete that cascades children and assert the bump on each PostgreSQL major in use. Bump parent versions from child tables in BEFORE row triggers when you force row security. Cascades write children as the owner, and AFTER triggers miss.
- source: enterprise
- added: 2026-12-04

## RG03
Canonicalise the peer address before the loopback check. Bind network admin to a password that never leaves the server, plus a cookie tied to the session. A loopback check misses IPv4-mapped peers on a dual-stack listener, and PINs replicated to devices are not a safe network admin credential.
- source: enterprise
- added: 2026-11-19

## RG12
Let only the provider end a refund, and look up again any order whose reply was lost. A refund that expires by the clock lets a till refund twice when the provider is slow or its answer is lost.
- source: enterprise
- added: 2026-12-01

## RG15
Track which records arrived and count a missing link as hidden unless a purge marker exists. Fail closed on a synced link not seen yet. Tell not arrived apart from purged, or a purged harmless record hides all that link to it.
- source: enterprise
- added: 2026-12-04
