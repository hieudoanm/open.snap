# AGENTS.md — packages/landing

Next.js 16 (App Router) static-export marketing site for the Open Snap
Chromium extension, deployed to GitHub Pages at
`https://hieudoanm.github.io/open.snap/` (`basePath: "/open.snap"` in
production, empty in dev).

## Commands

```bash
pnpm install
pnpm dev
pnpm build          # static export -> out/
pnpm lint
pnpm typecheck
pnpm test           # vitest run --coverage (80% thresholds enforced)
pnpm format
pnpm e2e:screenshots
```

## Structure

- `src/app/layout.tsx` — metadata, Inter font, theme init script, JSON-LD
- `src/app/page.tsx` — marketing home (hero, features, how-it-works, CTA)
- `src/app/downloads/page.tsx` — install instructions (source build + zip)
- `src/app/{error,not-found}.tsx`, `sitemap.ts` — standard routes
- `src/components/marketing.tsx` — `SiteHeader`, `SiteFooter`, `Features`,
  `HowItWorks`, `PrivacyNote`
- `src/lib/paths.ts` — `BASE` export for production path prefix
- `public/` — `favicon.svg`/`logo.svg`/`og.svg` masters; `favicon.ico` and
  `og.png` rendered via `rsvg-convert` (regenerate, don't hand-edit)

## Conventions

- Keep `output: "export"` — no server features, API routes, or runtime data.
- daisyUI themes are `open-snap-light`/`open-snap-dark`; the init script key
  (`open-snap-theme`) and `data-theme` names must stay in sync.
- React + Tailwind CSS v4 + daisyUI 5; strict TypeScript; `@/*` path alias.
- Icons from `react-icons/pi` (Phosphor); dependencies pinned exactly.
- Unit tests use Vitest + Testing Library; v8 coverage thresholds ≥80% for
  statements, branches, functions and lines.
- Conventional Commits (commitlint); the repo root has no husky hooks yet —
  run `pnpm format` before committing.

## Validation

`pnpm lint && pnpm typecheck && pnpm test && pnpm build` from this directory;
`pnpm build` must produce `out/`.
