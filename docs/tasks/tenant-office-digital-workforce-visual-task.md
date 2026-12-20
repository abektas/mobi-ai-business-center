# Task — Tenant Office / Digital Workforce Visual Concept

**ID:** BC-UX-OFFICE-01  
**Status:** DESIGN INPUT / NOT APPROVED FOR IMPLEMENTATION  
**Priority:** Product UX concept  
**Owner:** Product design + Business Center architecture  
**Reference:** docs/architecture/tenant-office-digital-workforce-visual-concept.md

## Objective

Define a Mobi AI customer experience in which each customer company is represented as one digital office containing its own AI agents as distinctive professional characters. This replaces the city/tower metaphor as the preferred product direction.

## Required work

1. Review all user-provided visual references, including additional images that will be supplied later.
2. Produce an original Mobi AI office composition and agent character direction; do not copy third-party proprietary assets or exact layouts.
3. Define agent identity, role hierarchy, task handoff, status and activity states.
4. Map every visible state to tenant-scoped, timestamped agent/task/event data.
5. Define agent detail panel and customer-permitted interactions.
6. Specify desktop/mobile layouts, accessible labels, keyboard navigation, reduced-motion behaviour, and a non-3D fallback.
7. Verify consistency with the existing SaaS product plan, tenant isolation, customer data boundary, MAI-01 PDP, Danışman stop, human approval rules, and D-01/D-01.1 boundaries.

## Explicit exclusions

- No city, city map, or separate tower/building metaphor as the primary experience.
- No fabricated agent activity or simulated workflow state.
- No customer ability to create/remove agents or change technical configuration, integrations, models, policies, or permissions.
- No terminal, shell, remote command, or direct customer infrastructure access.
- No change to MAI-01, D-01, D-01.1, ADR acceptance status, or tenant security boundaries.
- No application code, database schema, migration, infrastructure, deployment, or production asset implementation under this design task.

## Acceptance criteria

- One isolated office experience per customer tenant.
- Distinct and consistent professional character identity for each agent.
- Manager/coordinator and specialist agents are visually distinguishable.
- Status and handoffs are backed by real events and accessible without relying on colour or animation alone.
- Customer agent interactions obey existing role and PDP boundaries.
- Responsive, reduced-motion, keyboard, and non-3D fallback are documented.
- Additional user reference images have been reviewed before the visual specification is marked final.
- Implementation remains unapproved until a separate explicit approval.

## Current status

The user has supplied two reference screenshots showing (a) a mission lead selecting a specialist crew represented by individual dark, formal character portraits and (b) a dark mission/task control interface. The user clarified that each customer company should be represented as one office containing its agents; a city and separate buildings are not wanted. Further reference images are expected, so character and office art direction remains provisional.
