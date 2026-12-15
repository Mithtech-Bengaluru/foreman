# Medusa
- group: medusa
- skill: medusa-dev

## M01
Name every Mithtech plugin, module or extension `mithusa-<name>`. Show users only the product name in admin labels, page titles and the README.

## M03
Detect the Medusa version. These rules are for v2; say so when a project is v1.

## M04
Apply E01 with: the built-in commerce modules, installed plugins, our mithusa- plugins, src/modules, workflows and routes. For a new project, check medusa-factory first.

## M05
Apply E03 in this order: the module or plugin that owns the domain, a generic mithusa- plugin, then the customer project's src/ (or `mithusa-<customer>` when several of their stores share it).

## M06
Extend core, never fork it: module links, workflow hooks and steps, subscribers, src/api routes, admin widgets, and Query for cross-module reads.

## M08
Put business logic in workflows with compensation. Keep routes thin and validate them with zod.

## M09
Define models with model.define and generate migrations with the CLI. Never access another module's tables.

## M10
Use strict TypeScript with no `any`. Verify the signature of every webhook.

## M11
Publish plugins as `@mithtech-medusa/mithusa-<name>` to the private registry, with your own npm config. Use semver, @medusajs/* as peerDependencies, a README and a CHANGELOG.
- ref: true
