# AGENTS.md — open.snap

Chromium MV3 extension for visible/full-page screenshots and visible/full-page
scan videos, plus a Next.js landing site. pnpm workspace, Node >= 20.

## Structure

- `packages/extensions/browsers` — `@open-snap/browser`, the Chromium MV3
  extension (TypeScript, webpack, Vitest). See its `AGENTS.md`.
- `packages/landing/` — `@open-snap/landing`, Next.js static export
  marketing/downloads site deployed to GitHub Pages at
  `https://hieudoanm.github.io/open.snap/` (`basePath: "/open.snap"`). See its
  `AGENTS.md`.
- `assets/` — branding SVG sources and asset sync scripts.

## Commands

```bash
pnpm install
pnpm build        # -r build across the workspace
pnpm typecheck    # -r typecheck
pnpm test         # -r test
pnpm --filter @open-snap/browser test:coverage   # extension coverage (>=80%)
pnpm --filter @open-snap/browser icons           # regenerate toolbar PNGs
```

## Conventions

- Runtime extension code stays dependency-free — no remote code, analytics, or
  telemetry; devDependencies (webpack/typescript/vitest) are build-time only.
- Do not add broad host permissions. `activeTab` plus explicit user action is
  intentional.
- Conventional Commits (commitlint enforced via husky).

## Validation

`pnpm typecheck` + `pnpm test` + `pnpm build` green. For behavioral validation,
load `packages/extensions/browsers/dist/open-snap` at `chrome://extensions` and
click the toolbar action and test all four widget actions on a normal HTTPS
page.
