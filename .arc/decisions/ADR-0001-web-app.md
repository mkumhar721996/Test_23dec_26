---
id: ADR-0001
category: component
title: Web App
status: accepted
superseded_by: null
component_id: comp_web_app
responsibility: 'Customer-facing storefront: catalogue browsing, search, cart, checkout
  and account pages.'
kind: web_ui
split_reason: Browser client is a separate runtime from the API.
talks_to:
- component_id: comp_commerce_api
  interaction: sync
  evidence: Storefront calls the API
- component_id: comp_identity_provider
  interaction: sync
  evidence: Managed identity provider
rule: The Web App reaches backend data only through the Commerce API.
evidence:
- type: human
  ref: I want to build Advanced E commerce Application
  by: the project owner
  date: '2026-12-23'
basis: stated
draft_key: components|web app
---

## Context

Kept separate because Browser client is a separate runtime from the API.

Grounded in the person's words ("I want to build Advanced E commerce Application").

## Decision

**Rule.** The Web App reaches backend data only through the Commerce API.

Customer-facing storefront: catalogue browsing, search, cart, checkout and account pages.

## Talks to

- **Commerce API** (sync) — Storefront calls the API
- **Identity Provider** (sync) — Managed identity provider

## Alternatives considered

The draft recorded none for this component.

## Consequences

The draft recorded none for this component.

## Revisit when

The reason it is kept separate no longer holds (Browser client is a separate runtime from the API).

## Evidence

Basis: stated.
- Stated by the project owner on 2026-12-23: "I want to build Advanced E commerce Application"
