# Pattern: Rename across apps (any stack)
Use when: A function, class, DocType, field, package or app name changes and more than one place uses it.
Size: S in one repo with no data change. L when it touches several apps or stored data: follow rule P17 for the order of work.

1. List every place: `git grep -nw '<old>'` in each repo that can use the name, and the catalogue (`<kit>/../catalog/`). Include strings, JSON, fixtures, hooks, docs, print formats and saved settings.
2. Code names: preview with ast-grep, which matches code and not text: `ast-grep run -p 'old_name($$$A)' -r 'new_name($$$A)' -l python <dir>`. Use one pattern each for calls, imports and definitions. Not installed: use the editor's rename, or exact edits.
3. Check the preview, then run the same command with `--update-all`. Never run it over vendored code or generated files.
4. Names in strings, JSON and file paths: ast-grep misses them. Change them by exact match, one kind at a time, and read the diff.
5. Stored data (DocType, field, setting or table name): write a patch that is safe to run twice. Example: `frappe.rename_doc` or `rename_field`. For an app rename: add the new package beside the old one. Switch the dependents, rename each site and migrate. Then remove the old package. Rehearse it on a throwaway site. Back up first; production data needs the user's yes.
6. Public names that other repos or customers call: keep the old name as a thin alias for one release, and note its removal date.
7. Run `node <kit>/scripts/test-changed.mjs` in each repo, then repeat step 1. Only aliases, patches and changelogs may still hold the old name.
