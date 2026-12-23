---
id: ADR-0005
category: component
title: Payment Provider
status: accepted
superseded_by: null
component_id: comp_payment_provider
responsibility: Hosted payment processing for checkout, run on Stripe; the project
  only calls it and receives its webhooks.
kind: managed_service
split_reason: A provider hosts it; the project neither builds nor runs it.
rule: Card data is handled only by the payment provider; the project never stores
  card numbers.
evidence:
- type: human
  ref: Stripe (my recommendation; nothing in the project names one)
  by: the project owner
  date: '2026-12-23'
basis: stated
draft_key: components|payment provider
---

## Context

Kept separate because A provider hosts it; the project neither builds nor runs it.

Grounded in the person's words ("Stripe (my recommendation; nothing in the project names one)").

## Decision

**Rule.** Card data is handled only by the payment provider; the project never stores card numbers.

Hosted payment processing for checkout, run on Stripe; the project only calls it and receives its webhooks.

## Alternatives considered

The draft recorded none for this component.

## Consequences

The draft recorded none for this component.

## Revisit when

The reason it is kept separate no longer holds (A provider hosts it; the project neither builds nor runs it).

## Evidence

Basis: stated.
- Stated by the project owner on 2026-12-23: "Stripe (my recommendation; nothing in the project names one)"
