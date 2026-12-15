# enterprise-core: reference

Rare rules and lessons. Generated from `kit/rules/` and `kit/lessons/`; edit those files, not this one.

## Lessons
- EG01: Read a payout balance as of the run date, or block overlapping runs. Test out-of-order periods; mixed dates once paid one balance twice.
- EG02: Cap the text length before PII regexes, and keep dates out of the phone pattern. Test date-plus-phone strings; long text made the email pattern quadratic.
- EG04: Start local test servers with an allow-list of env vars, such as the database URL and app secret. A full env file can reach real ERP, push and mail services.
- EG05: Read how the client resends rows before you refuse or defer, and test one document per push. A server rule tying a synced row to its document must handle the row arriving first, or the row is lost or loops.
- EG06: Test a parent delete that cascades children and assert the bump on each PostgreSQL major in use. Bump parent versions from child tables in BEFORE row triggers when row security is forced. Cascades write children as the owner, and AFTER triggers miss.
