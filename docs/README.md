# Open Snap — Documentation

Normative product and engineering specification for Open Snap, a Chromium
Manifest V3 extension for screenshots and tab videos, plus its static marketing
site.

| Document                                              | Contents                                   |
| ----------------------------------------------------- | ------------------------------------------ |
| [00 — Overview](00-overview.md)                       | Product summary, scope, current status     |
| [01 — Requirements](01-requirements.md)               | Functional and non-functional requirements |
| [02 — Features](02-features.md)                       | Feature inventory and user-facing behavior |
| [03 — User Stories](03-user-stories.md)               | Usage scenarios and acceptance criteria    |
| [04 — Architecture](04-architecture.md)               | Repo layout, extension contexts, data flow |
| [05 — Data Model](05-data-model.md)                   | Types, message protocol, persisted state   |
| [06 — API Specification](06-api-specification.md)     | Module surfaces and function contracts     |
| [07 — UI/UX Design](07-ui-ux-design.md)               | Popup, landing routes, themes              |
| [08 — Tech Stack](08-tech-stack.md)                   | Dependencies and tooling                   |
| [09 — Testing Strategy](09-testing-strategy.md)       | Unit, coverage, and manual validation      |
| [10 — Implementation Plan](10-implementation-plan.md) | Done / in-progress / next checklist        |
| [11 — Deployment](11-deployment.md)                   | CI pipeline, Pages, extension artifacts    |
| [12 — Operations](12-operations.md)                   | Commands, troubleshooting, conventions     |

## Status

The repository is scaffolded: `packages/extensions/browsers` implements the full
MV3 extension in TypeScript (background orchestration, content-script page
control, offscreen stitching/recording, floating widget) with a Vite build and
vitest suite; `packages/landing` ships the marketing/downloads site. See
`10-implementation-plan.md` for what is planned next.
