---
id: ADR-0003
category: component
title: Background Worker
status: accepted
superseded_by: null
component_id: comp_background_worker
responsibility: 'Runs asynchronous jobs: order confirmation emails, inventory sync,
  search indexing and other background work.'
kind: worker
split_reason: Background work runs outside the request path of the API.
talks_to:
- component_id: comp_relational_database
  interaction: shared-storage
  evidence: Worker reads and updates job state
rule: Long-running or deferred work runs in the Background Worker, never in an API
  request.
evidence:
- type: driver
  ref: E-commerce needs asynchronous order and notification processing
basis: derived
draft_key: components|background worker
---

## Context

Kept separate because Background work runs outside the request path of the API.

Grounded in the driver: E-commerce needs asynchronous order and notification processing.

## Decision

**Rule.** Long-running or deferred work runs in the Background Worker, never in an API request.

Runs asynchronous jobs: order confirmation emails, inventory sync, search indexing and other background work.

## Talks to

- **Relational Database** (shared-storage) — Worker reads and updates job state

## Alternatives considered

The draft recorded none for this component.

## Consequences

The draft recorded none for this component.

## Revisit when

The reason it is kept separate no longer holds (Background work runs outside the request path of the API).

## Evidence

Basis: derived.
- Driver: E-commerce needs asynchronous order and notification processing
