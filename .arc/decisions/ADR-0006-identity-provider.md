---
id: ADR-0006
category: component
title: Identity Provider
status: accepted
superseded_by: null
component_id: comp_identity_provider
responsibility: Hosted customer sign-in and token issuance, run on Auth0; the project
  only calls it.
kind: managed_service
split_reason: A provider hosts it; the project neither builds nor runs it.
rule: Customer sign-in is delegated to the managed identity provider; the API accepts
  only tokens it issued.
evidence:
- type: human
  ref: Managed identity provider (e.g. Auth0) (my recommendation)
  by: the project owner
  date: '2026-12-23'
basis: stated
draft_key: components|identity provider
---

## Context

Kept separate because A provider hosts it; the project neither builds nor runs it.

Grounded in the person's words ("Managed identity provider (e.g. Auth0) (my recommendation)").

## Decision

**Rule.** Customer sign-in is delegated to the managed identity provider; the API accepts only tokens it issued.

Hosted customer sign-in and token issuance, run on Auth0; the project only calls it.

## Alternatives considered

The draft recorded none for this component.

## Consequences

The draft recorded none for this component.

## Revisit when

The reason it is kept separate no longer holds (A provider hosts it; the project neither builds nor runs it).

## Evidence

Basis: stated.
- Stated by the project owner on 2026-12-23: "Managed identity provider (e.g. Auth0) (my recommendation)"
