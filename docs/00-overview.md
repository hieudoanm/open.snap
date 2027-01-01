# 00 — Overview

## Product

Open Snap is a Chromium browser extension (Manifest V3) that captures web pages
as images and videos, distributed with a static marketing site.

Four capture actions are exposed from the floating in-page widget (mounted by
clicking the toolbar action):

- **Visible-part picture** — screenshot of exactly what is on screen.
- **Entire-page picture** — scroll-and-stitch composite of the full page.
- **Visible-part video** — tab recording (WebM + tab audio) until stopped.
- **Entire-page video** — automatic vertical scan recording of the whole page.

## Scope

- Chromium 116+ only (Chrome, Edge, Brave, Arc and similar). Firefox and Safari
  lack the required `tabCapture`/`offscreen` APIs.
- No accounts, no sync, no servers — captures download straight to the user's
  `Downloads/open-snap/` folder.
- Privacy-first: no host permissions beyond `activeTab`, no remote code, no
  analytics or telemetry.

## Repository layout

| Path                           | Purpose                                                  |
| ------------------------------ | -------------------------------------------------------- |
| `packages/extensions/browsers` | `@open.snap/browser` — the extension (Vite + TypeScript) |
| `packages/landing`             | `@open.snap/landing` — marketing site (Next.js)          |
| `assets/`                      | Canonical branding SVGs and sync scripts                 |
| `docs/`                        | This specification series                                |
| `.github/`                     | Community files, templates, CI/Pages workflows           |

## Current status

Both packages build and test green. The extension is loadable unpacked from
`packages/extensions/browsers/typescript/dist/v3/`; the landing deploys to
GitHub Pages. See `10-implementation-plan.md` for the roadmap.
