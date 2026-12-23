---
id: ADR-0008
category: integration_surface
title: 'Integration: Auth0 (outbound)'
status: accepted
superseded_by: null
component_id: null
rule: Sign-in uses Auth0 over OIDC; no passwords are stored in the application database.
evidence:
- type: human
  ref: Managed identity provider (e.g. Auth0) (my recommendation)
  by: the project owner
  date: '2026-12-23'
basis: stated
draft_key: integration_surface|auth0|
---

## Context

Grounded in the person's words ("Managed identity provider (e.g. Auth0) (my recommendation)").

## Decision

**Rule.** Sign-in uses Auth0 over OIDC; no passwords are stored in the application database.

Auth0 (outbound)

## Revisit when

The external system or the way this system talks to it changes.

## Evidence

Basis: stated.
- Stated by the project owner on 2026-12-23: "Managed identity provider (e.g. Auth0) (my recommendation)"
