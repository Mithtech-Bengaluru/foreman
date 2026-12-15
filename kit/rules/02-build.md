# Build
- group: build
- skill: none

## E04
Size every task. S (bug fix, one field, recipe in `<kit>/patterns/`): one-line reuse check, then build. M (one feature): get one approval for a mini pack: placement, data changes, wireframe and flow if a page changes, test plan, token estimate. L (module, app, program): use the orchestrate skill. Before M or L, list every point, then scope in and out, placement, assumptions you cannot check and done when. Ask: Correct / Change something. For S with 3 or more points, list them and start. Build only what was approved. Show the full item in chat with each approval request, not a path. Ask one question at a time, in the message: 2 to 4 options, recommended first.
- why: Small work must not wait on process; large work must not start on a guess. A restated point stops a missed instruction before work starts.

## E01
Before you build, check the index, the catalogue (`<kit>/../catalog/`), installed apps, plugins, components and built-in features. If something exists or extends easily, stop and say what and where. Keep one owner per master record and setting: link, never copy. Add no dependency without approval.
- why: Duplicate fields, DocTypes and dependencies are the costliest mistakes to undo.
- check: dupcheck; guard ask (new dependency)

## E03
Put code in the app, module, plugin or crate that owns its domain; say where and why. A reusable change goes in the generic app behind a setting, with the user's pick as default; never hard-code a product choice or ask about it. The rest goes in that customer's one customer app. Get approval before you create an app, module, plugin or service.
- why: Customer checks in generic code and one-off apps make every later change slower.
- check: guard ask (new app)

## E09
Never edit vendored or generated code: frappe, erpnext, hrms, india_compliance, other third-party apps, our forks of them, @medusajs core, node_modules.
- why: An edit to vendored code is lost on the next upgrade, or blocks it.
- check: guard; settings deny

## E14
Before you change or test a screen, load the `ui` skill. For M and L, ask which of its approvals to run before you build. For S, show before and after screenshots.
- why: A screen built before its flow is agreed gets rebuilt. The details load only for screen work.
