# medusa-dev: reference

Rare rules and lessons. Generated from `kit/rules/` and `kit/lessons/`; edit those files, not this one.

## Rules
- M11: Publish plugins as `@mithtech-medusa/mithusa-<name>` to the private registry. Commit an npm config that names the scope registry, with no token (E10). Use semver, @medusajs/* as peerDependencies, a README and a CHANGELOG.

## Lessons
- MG01: Dry-run the env sync, read the key diff, and add only the new keys by hand when other keys differ. A deploy env-sync from a local env file can silently change access lists when the local copy has drifted from production.
