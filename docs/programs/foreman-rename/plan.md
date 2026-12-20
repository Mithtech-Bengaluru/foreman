# G3: rename

One unit, built in the coordinator session (orchestrate: a one-unit program is built in place). One wave.

| Unit | Wave | Owned files | Model/effort | Reason | Tokens | Owner |
|---|---|---|---|---|---|---|
| rename | 1 | every file in R03 to R11, plus kit/tests/run.mjs | this session | mechanical text and path change | 150k | session |

Order:
1. Owner renames the three remote repos (R01). The build does not wait for it.
2. Code, docs and tests (R03 to R07, R09 to R11). Targeted tests, then the full gate once.
3. Owner's typed yes, then push to the new Forgejo address (R02 first).
4. Move `~/mithtech-kit`, symlink, installer run, doctor (R08).
5. Move the session folder and write the MacBook Air steps (R12).

Done when: the gate passes; `git grep` shows the old names only in back-compat code and history; `install.mjs --doctor` passes from `~/foreman`; the push reached `mithtech/foreman`.
