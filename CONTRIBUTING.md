# Contributing to Open Snap

Thanks for contributing to Open Snap — a Chromium MV3 extension for visible and
full-page screenshots plus tab videos, with a static marketing site.

## Repository layout

- `packages/extensions/browsers` — `@open-snap/browser`, the TypeScript
  Vite-built extension workspace. TypeScript sources live under
  `typescript/src/{background,content,offscreen,shared}`; entry points are each
  context's `index.ts`.
- `packages/landing` — `@open-snap/landing`, Next.js static-export site deployed
  to GitHub Pages at `https://hieudoanm.github.io/open.snap/`.
- `assets/` — canonical branding SVGs; `assets/svg-to-png.sh` and
  `assets/sync-assets.sh` regenerate PNG/ICO files and sync them into
  `packages/landing/public/`.
- `docs/` — product and engineering specification.
- `.github/` — community files, issue/PR templates, and CI/Pages automation.

## Ground rules

- Keep extension runtime code dependency-free: content scripts and offscreen
  documents use only Web Extension APIs — no remote code, analytics, or
  telemetry.
- Do not add broad host permissions. `activeTab` plus explicit user action is
  intentional.
- Offscreen documents only use `chrome.runtime`; all other extension APIs stay
  in `background.js`/entries. Media/image blobs are minted as object URLs
  offscreen and downloaded by the service worker.
- Full-page image capture uses scroll-and-stitch; full-page video means an
  automatic vertical scan, not simultaneous capture of offscreen pixels.
- The landing site stays a static export — no API routes or server features.
- Update the relevant numbered document in `docs/` when product behavior,
  architecture, or operations change.

## Development

```bash
pnpm install
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

Package-scoped commands:

```bash
pnpm --filter @open-snap/browser build     # vite -> typescript/dist/v3
pnpm --filter @open-snap/browser test:coverage
pnpm --filter @open-snap/landing dev
pnpm --filter @open-snap/landing e2e:screenshots
```

Regenerate branding with:

```bash
./assets/svg-to-png.sh
./assets/sync-assets.sh
```

Git hooks (Husky + lint-staged + commitlint) enforce Conventional Commits and
Prettier formatting on commit.
