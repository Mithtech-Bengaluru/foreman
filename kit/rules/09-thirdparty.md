# Third-party code
- group: thirdparty
- skill: none

## E09
Never edit vendored code: frappe, erpnext, hrms, india_compliance, other third-party apps, our forks of them, @medusajs core, node_modules, generated code.
- why: An edit to vendored code is lost on the next upgrade, or blocks it.
- check: guard; settings deny
