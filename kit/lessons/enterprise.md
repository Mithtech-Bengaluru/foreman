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
- source: merqPOS
- added: 2026-12-02

## EG06
Test a parent delete that cascades children and assert the bump on each PostgreSQL major in use. Bump parent versions from child tables in BEFORE row triggers when row security is forced. Cascades write children as the owner, and AFTER triggers miss.
- source: ergon
- added: 2026-12-04
