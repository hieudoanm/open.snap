# AGENTS.md — open.snap

Chromium MV3 extension for visible/full-page screenshots and visible/full-page
scan videos. Runtime code is dependency-free JavaScript; no npm install is
needed.

## Structure

- `manifest.json` — Chromium MV3 manifest.
- `background.js` — service worker: capture orchestration, downloads, state.
- `content.js` — injected page helper: measure, scroll, warm, restore.
- `offscreen.js` / `offscreen.html` — canvas stitching and MediaRecorder.
- `popup.html` / `popup.css` / `popup.js` — toolbar UI.
- `scripts/build.mjs` — validation and zip packaging.
- `scripts/generate_icons.py` — regenerates PNG icons.
- `packages/extensions/` — workspace extension packages (`@open-snap/browser`).
- `packages/landing/` — `@open-snap/landing`, Next.js 16 static export
  marketing/downloads site deployed to GitHub Pages at
  `https://hieudoanm.github.io/open.snap/` (`basePath: "/open.snap"`). See its
  `AGENTS.md`.
- `dist/open-snap/` — loadable build output; `download/` — zip artifact.

## Commands

```bash
pnpm check
pnpm build        # root: -r build across the workspace
pnpm icons
pnpm --filter @open-snap/landing dev|build|test|lint|typecheck
```

## Conventions

- Keep runtime code dependency-free and do not add remote code, analytics, or
  telemetry.
- Offscreen documents only use `chrome.runtime`; all other extension APIs stay
  in `background.js`. Media/image blobs are minted as object URLs offscreen and
  downloaded by the service worker.
- Do not add broad host permissions. `activeTab` plus explicit user action is
  intentional.
- Full-page image capture uses scroll-and-stitch; full-page video means an
  automatic vertical scan, not simultaneous capture of offscreen pixels.

## Validation

Run `pnpm check` and `pnpm build`. For behavioral validation, load
`dist/open-snap` at `chrome://extensions` and test all four popup actions on a
normal HTTPS page.
