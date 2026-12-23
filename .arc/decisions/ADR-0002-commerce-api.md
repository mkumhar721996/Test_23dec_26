---
id: ADR-0002
category: component
title: Commerce API
status: accepted
superseded_by: null
component_id: comp_commerce_api
responsibility: Single API for catalogue, cart, orders, customers and payments orchestration;
  the only writer of the relational database.
kind: api_service
split_reason: Server-side business logic and data access cannot run in the browser
  client.
talks_to:
- component_id: comp_relational_database
  interaction: sync
  evidence: API owns persistence
- component_id: comp_payment_provider
  interaction: sync
  evidence: Stripe
- component_id: comp_identity_provider
  interaction: sync
  evidence: Managed identity provider
rule: All business rules and database writes for orders and catalogue go through the
  Commerce API.
evidence:
- type: human
  ref: I want to build Advanced E commerce Application
  by: the project owner
  date: '2026-12-23'
basis: stated
draft_key: components|commerce api
---

## Context

Kept separate because Server-side business logic and data access cannot run in the browser client.

Grounded in the person's words ("I want to build Advanced E commerce Application").

## Decision

**Rule.** All business rules and database writes for orders and catalogue go through the Commerce API.

Single API for catalogue, cart, orders, customers and payments orchestration; the only writer of the relational database.

## Talks to

- **Relational Database** (sync) — API owns persistence
- **Payment Provider** (sync) — Stripe
- **Identity Provider** (sync) — Managed identity provider

## Alternatives considered

The draft recorded none for this component.

## Consequences

The draft recorded none for this component.

## Revisit when

The reason it is kept separate no longer holds (Server-side business logic and data access cannot run in the browser client).

## Evidence

Basis: stated.
- Stated by the project owner on 2026-12-23: "I want to build Advanced E commerce Application"
