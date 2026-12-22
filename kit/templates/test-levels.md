# Test levels (rule E06)
Pick the highest level that fits any part of the change. Name it in the plan or the brief.

|Level|Work|Tests|
|---|---|---|
|style|Text, docs, colours, spacing|Lint and types|
|connection|A proven part or a generated screen, used unchanged|One save and load; one user without access; one look in a browser|
|changed|An existing feature, extended|Connection tests, plus tests of the changed part|
|new|A new feature|Normal use, limits, errors, permissions, and one full journey in a browser|
|critical|Money, permissions, data or a shared contract|The level above that fits, plus the module's full suite, even when the part is reused|

## Proven
- Proven today: TonalDepth parts and screen types, unchanged, on the version the app already uses. Do not run TonalDepth's own tests in an app.
- After a TonalDepth version change, open each of the app's screens once.
- An edited copy is not proven. Two proven parts together still need the connection tests.

## Tests that catch more
- Test as a second user, not only as Administrator.
- Click new journeys in a real browser. A server test does not see a broken screen.
- For `new` and `critical`: break the code once on purpose and see a test fail. Then restore it. If no test fails, improve the test.

## When
- Quick runs: as often as they help. A run over one minute: once, when the change is complete.
- Every push: one full gate on the final commit.
- No test plan catches every bug. When you find one after a passed gate, add its test and record it: `node <kit>/scripts/gate.mjs --escaped <kind> "<one line>"`. Kinds: browser, permission, live-setup, connection, logic, data, other.
