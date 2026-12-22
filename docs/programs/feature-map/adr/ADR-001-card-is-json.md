# ADR-001: the card is JSON, not YAML
- Status: proposed
- Reason: Foreman runs on plain Node with no packages. YAML needs a new dependency on every computer.
- Result: the file is `feature.json`. The fields in plan.md section 3 stay the same.
