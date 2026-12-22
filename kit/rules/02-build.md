# Build
- group: build
- skill: none
- purpose: How Claude sizes a task, gets approval and picks the place for code.

## E04
Size every task. S (bug fix, one field, recipe in `<kit>/patterns/`): one-line reuse check, list 3 or more points, build. M (one feature): one approval for a mini pack (`<kit>/templates/pack.md`). L (module, app, program): orchestrate skill. Build only approved work; show the full item when you ask. In approved work, ask only about money, permissions, data, dependencies, scope and what E07 and E08 name. Decide what is easy to undo; list it at the end.
- title: Size the task and get approval first
- why: Small work must not wait on process; large work must not start on a guess. A restated point stops a missed instruction before work starts. Owner, 2026-12-23: sessions asked again about points an approval already covered. The list at the end is headed "Decided for you".
- check: ask-hint hook (report only: tells the session when a question looked covered)

## E01
Check what exists before you build: index, catalogue (`<kit>/../catalog/`), installed apps, plugins, components, built-in features. If something fits or extends easily, stop and say what and where. Keep one owner per master record and setting: link, never copy. Add no dependency without approval.
- title: Look for what exists before you build
- why: Duplicate fields, DocTypes and dependencies are the costliest mistakes to undo.
- check: guard ask (new dependency); dupcheck (run by hand, no hook runs it)

## E03
Put code in the app, module, plugin or crate that owns its domain; say where and why. Put reusable changes in the generic app behind a setting, with the user's pick as default. Put the rest in that customer's one customer app. Get approval before you create an app, module, plugin or service.
- title: Put code where it belongs
- why: Customer checks in generic code and one-off apps make every later change slower.
- check: guard ask (new app)

## E09
Never edit vendored or generated code: third-party apps, our forks of them, @medusajs core, node_modules.
- title: Leave other people's code alone
- why: An edit to vendored code is lost on the next upgrade, or blocks it.
- check: guard; settings deny

## E14
Load the `ui` skill before you change or test a screen (U01).
- title: Load the screen rules before screen work
- why: Screen rules load only for screen work. U01 owns the wireframe approval.
