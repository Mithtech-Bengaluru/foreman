# ADR-004: a proof is checked, not trusted
- Status: proposed (review of 2026-12-23)
- A proof file can be written by hand, by a person or a session. So no step trusts the file alone.
- `verify` compares the installed copy with the proven commit, the framework in use with the proof, and the app's override places. Only then are the feature's own tests skipped.
- The owner's `accept` checks an offered proof against the code at the named commit. "Approved" needs a test run on the owner's computer.
- Two kinds: the release proof in the feature's repo, and a local proof on one computer for its own framework version. No computer rewrites the release proof for its own environment.
- "Code changed" is the git diff from the proven commit, without the card and the proof. No hash code is added.
- Money, permission and personal-data features skip their own tests only when approved (owner decision D4).
