# {{Gate}} pack: {{module}} ({{slug}})
<!-- One page. Mermaid diagrams. Label sections with their TOGAF phase. -->

## A Architecture Vision
- Confirmed bullets: {{link to CONFIRM FIRST bullets}}. Stakeholders: {{roles}}. Constraints: {{constraints}}.

## B Business
- Capabilities: {{list}}
- Processes and roles: {{list}}

## C Data
| Entity | Reused / Extended / New | Owner (app/module) | Notes |
|---|---|---|---|
| {{Customer}} | Reused | erpnext | {{Link only}} |

```mermaid
erDiagram
  CUSTOMER ||--o{ EXAMPLE : has
```

## C Application
| Capability | Placement | Generic or customer | Why |
|---|---|---|---|

## D Technology
- Stack, hosting, integrations: {{list}}

```mermaid
flowchart LR
  A[Source] --> B[Owner app]
```

## Decisions (ADRs)
- ADR-{{NNN}}: {{title}}, see `adr/`

## Requirement coverage
| Req ID | exists / extend / new | Owner |
|---|---|---|

## Mini pack (size M, one approval)
List: every point of the request, scope in and out, placement, data changes, wireframe if a page changes, assumptions, done when, test plan, token estimate.
