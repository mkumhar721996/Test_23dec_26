---
id: ADR-0004
category: component
title: Relational Database
status: accepted
superseded_by: null
component_id: comp_relational_database
responsibility: System of record for catalogue, customers, carts and orders; runs
  on PostgreSQL.
kind: infrastructure
split_reason: Backing service the project uses but does not build.
rule: Order and customer data is stored in PostgreSQL with transactional guarantees.
evidence:
- type: human
  ref: PostgreSQL (my recommendation)
  by: the project owner
  date: '2026-12-23'
basis: stated
draft_key: components|relational database
---

## Context

Kept separate because Backing service the project uses but does not build.

Grounded in the person's words ("PostgreSQL (my recommendation)").

## Decision

**Rule.** Order and customer data is stored in PostgreSQL with transactional guarantees.

System of record for catalogue, customers, carts and orders; runs on PostgreSQL.

## Alternatives considered

The draft recorded none for this component.

## Consequences

The draft recorded none for this component.

## Revisit when

The reason it is kept separate no longer holds (Backing service the project uses but does not build).

## Evidence

Basis: stated.
- Stated by the project owner on 2026-12-23: "PostgreSQL (my recommendation)"
