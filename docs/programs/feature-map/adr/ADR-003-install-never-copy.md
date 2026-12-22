# ADR-003: library features are installed, never copied
- Status: accepted by the owner's "Correct" of 2026-12-23
- The "copy, never import" ruling of 2026-11-26 has an exception for running services. Library features now fall under it.
- Apps call only what the card lists under `offers`.
