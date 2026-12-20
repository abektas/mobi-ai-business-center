# Mobi AI Business Center — Tenant Office / Digital Workforce Visual Concept

**Status:** DRAFT — VISUAL REFERENCE INTAKE OPEN  
**Date:** 2026-12-20  
**Scope:** Product UX concept only. This document does not authorize implementation or change security, identity, tenant, MAI-01, D-01, or D-01.1 decisions.

## 1. Product concept

Represent each customer company as its own **digital office** inside the customer Business Center. The office contains that company's assigned AI workforce. Do not use a shared city, city map, or separate tower/building metaphor as the primary representation.

The office is a visual workspace, not a simulation of physical premises. Its purpose is to make the company's digital employees, their responsibilities, current work, and collaboration legible at a glance.

## 2. Office and tenant boundaries

- One tenant maps to one logically isolated office experience.
- A customer can view only its own office, agents, tasks, workflow activity, approvals, reports, and permitted metrics.
- No cross-tenant office directory, avatar, activity, or metadata is exposed to customer users.
- Mobi AI personnel may use a separate internal management console with explicitly separate identity, roles, permissions, and data access.
- The office metaphor does not change the underlying per-customer isolated Hermes runtime or customer-side data boundary.

## 3. Agent representation

Each digital employee is represented by a distinctive, professional character/avatar placed within the office scene.

Each agent identity can show:
- Display name and business role.
- Expertise and responsibility summary.
- Reporting/manager relationship.
- Current state: available, working, awaiting approval, blocked/stopped, completed recently, offline/error.
- Current task title where the customer is permitted to see it.
- A clear interaction target to open the agent's profile and permitted activity details.

The supplied visual references favour realistic, dark, formal, human-like characters in business attire with individual silhouettes and appearance. Treat these as the current art direction, not a final asset specification. Additional user reference images are expected before visual design is frozen.

## 4. Office composition and hierarchy

- The office should feel like one coherent company workspace.
- The coordinating/manager agent should have a visually prominent position, without implying authority to bypass MAI-01 or human approvals.
- Specialist agents should be arranged as a team around the work they perform; avoid city blocks, standalone towers, or a city map.
- Visual links between agents may show a task delegation or workflow handoff only when backed by real workflow/event data.
- The office must remain readable at desktop and mobile breakpoints; a compact list/card fallback is required for smaller screens and reduced-motion settings.

## 5. Activity and state feedback

Visual activity must be driven by actual, timestamped platform events and agent telemetry, not decorative simulation.

Suggested state language:
- Working: restrained cobalt/blue activity accent or motion.
- Awaiting approval: amber/orange attention state.
- Blocked or MAI-01 stop: explicit stopped/blocked state; no animation suggesting work continues.
- Completed: subtle completion indication.
- Offline/error: clearly distinguishable status and accessible text label.
- Available/idle: calm, non-animated presentation.

Colour must never be the sole status indicator. Provide text/icon labels, keyboard access, reduced-motion support, and a non-3D fallback.

## 6. Agent interaction

Selecting an agent opens a detail panel with:
- Identity, role, expertise, manager, and permitted capabilities.
- Current and recent tasks.
- Workflow handoffs and approval points.
- Performance and usage metrics permitted for the tenant.
- Audit/activity history visible to the current user.

Customer users may issue business tasks and use allowed operational controls. They cannot create/remove agents, change technical configuration, edit policies, change model/provider settings, install integrations, access terminal/shell, or grant permissions. Technical changes become Mobi AI service requests.

## 7. Visual direction

Current reference direction:
- Near-black / deep navy base.
- Restrained cobalt-blue active-state lighting; orange/amber reserved for attention and approval states.
- Premium, cinematic, realistic character portraits with distinct identities and professional clothing.
- High-contrast typography and compact operational panels.
- Character/avatar treatment should be consistent across the office, agent list, task detail, and notifications.

Do not copy a third-party site's proprietary assets, exact layout, or source code. Create original Mobi AI visual assets and interaction design.

## 8. Data and security constraints

- The office is a presentation layer over existing tenant-scoped agent/task/event records; it is not an execution environment.
- No avatar animation or workflow connection may fabricate an agent action, task, handoff, approval, or completion.
- Customer-visible content follows the existing data classification and egress rules.
- The central SaaS does not gain direct access to customer files, Hermes state, secrets, MCP/OAuth tokens, terminal, or database because of this visual feature.
- MAI-01 customer-side PDP remains the sole policy authority. DENY, REQUIRE_APPROVAL, and Danışman stop semantics remain unchanged.
- D-01 / D-01.1 scope and acceptance gates remain untouched.

## 9. Open design inputs

The user will provide additional reference images. Before freezing the visual specification, review those images and resolve:
- Character realism vs. stylisation and degree of customisation.
- Office environment style and camera perspective.
- Whether agents are seated/standing/represented as portrait figures.
- How team hierarchy and task handoffs are shown without visual clutter.
- Avatar creation/selection and brand consistency.
- Animation intensity and mobile fallback.

## 10. Acceptance criteria for the concept

- Each customer tenant is represented as one office, not a city.
- Only that tenant's assigned agents appear in its office.
- Agents have distinct, consistent visual identities.
- The coordinating agent and specialist roles are visually distinguishable.
- Status and activity reflect real telemetry/events and have accessible text equivalents.
- Selecting an agent reveals only information/actions permitted to the current user.
- Mobile, keyboard, reduced-motion, and non-3D fallbacks are specified.
- Existing tenant isolation, customer data boundary, MAI-01, Danışman stop, and human approval constraints remain intact.
- Final visual direction remains open until the user supplies the remaining reference images.
