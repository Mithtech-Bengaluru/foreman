# Medusa
- group: medusa
- skill: medusa-dev

## M01
Name every new Mithtech plugin, module or extension `mithusa-<name>`. Show users only the product name in admin labels, page titles and the README.

## M03
Read the Medusa version in package.json (`@medusajs/medusa` or `@medusajs/framework`; 2.x is v2). These rules are for v2; say so when a project is v1.

## M04
Apply E01 with: the built-in commerce modules, installed plugins, our mithusa- plugins, src/modules, workflows and routes. For a new project, check medusa-factory first.

## M05
Apply E03 in this order. First the module or plugin that owns the domain, then a generic mithusa- plugin, then the customer project's src/. Use `mithusa-<customer>` when several of their stores share the code.

## M06
Extend core, never fork it. Use module links, workflow hooks and steps, subscribers, src/api routes, admin widgets, and Query for cross-module reads.

## M08
Put business logic in workflows with compensation. Keep routes thin and validate them with zod.

## M09
Define models with model.define and generate migrations with the CLI. Never access another module's tables.
- check: guard (Medusa migration asks; production blocked)

## M10
Use strict TypeScript with no `any`. Verify the signature of every webhook.
- check: check-changed.mjs (report only)

## M11
Publish plugins as `@mithtech-medusa/mithusa-<name>` to the private registry. Commit an npm config that names the scope registry, with no token (E10). Use semver, @medusajs/* as peerDependencies, a README and a CHANGELOG.
- check: guard (publish asks)
- ref: true
