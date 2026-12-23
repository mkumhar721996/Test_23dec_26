# ADR Index

One line per decision — the rule, not the reasoning. Read the full ADR (`.arc/decisions/ADR-NNNN-*.md`) for context and rationale.

## Accepted — binding rules

| ADR | Category | Status | Rule |
|---|---|---|---|
| ADR-0001 | component | accepted | The Web App reaches backend data only through the Commerce API. |
| ADR-0002 | component | accepted | All business rules and database writes for orders and catalogue go through the Commerce API. |
| ADR-0003 | component | accepted | Long-running or deferred work runs in the Background Worker, never in an API request. |
| ADR-0004 | component | accepted | Order and customer data is stored in PostgreSQL with transactional guarantees. |
| ADR-0005 | component | accepted | Card data is handled only by the payment provider; the project never stores card numbers. |
| ADR-0006 | component | accepted | Customer sign-in is delegated to the managed identity provider; the API accepts only tokens it issued. |
| ADR-0007 | deployment_target | accepted | All components run locally or in dev-only environments, with no cloud-specific services required. |
| ADR-0008 | integration_surface | accepted | Sign-in uses Auth0 over OIDC; no passwords are stored in the application database. |

## Proposed — not binding (assumptions awaiting a person's confirmation)

| ADR | Category | Status | Rule |
|---|---|---|---|
| ADR-0009 | cross_cutting | proposed | Unconfirmed defaults, not requirements: Scale: small launch, no stated traffic figure.; Availability: no stated uptime target.; Compliance and data residency: none stated; card data stays with the payment provider.; Integration: Stripe API (bidirectional) |
