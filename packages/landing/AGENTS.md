# AGENTS.md — packages/landing

Next.js 16 (App Router) static-export landing page + Tailwind CSS v4 + DaisyUI
5, deployed to GitHub Pages at `https://hieudoanm.github.io/open.snap/`
(project site — `basePath: "/open.snap"`, `assetPrefix` likewise in
production).

## Commands

```bash
pnpm install
pnpm dev            # dev server (basePath applies)
pnpm build          # static export -> out/ (uploaded to Pages by CI)
pnpm lint
pnpm typecheck
pnpm test           # vitest run --coverage (80% thresholds enforced)
pnpm format
pnpm e2e:screenshots
```

## Structure

- `src/app/layout.tsx` — metadata, fonts, JSON-LD, and the global
  `Navbar`/`Footer` (all content passed as props).
- `src/app/page.tsx` — page content as data passed to the shared components
  (`Hero`, `Features`, `SectionHead`, `Terminal`, `CTA`).
- `src/app/downloads/page.tsx` — download links to `latest` release assets via
  the shared `DownloadsTemplate`.
- `src/app/{error,global-error,loading,not-found}.tsx`, `sitemap.ts` —
  standard routes, byte-similar across repos.
- `src/components/molecules/` — shared components (`Navbar`, `Hero`,
  `Features`, `CTA`, `Footer`, `SectionHead`, `Terminal`, `ThemeToggle`).
  These files are **byte-identical across all `hieudoanm/*/packages/landing`
  repos** (only the theme names in `ThemeToggle` differ per repo) — do not
  fork them; pass content via props instead.
- `src/components/templates/` — shared templates (`DownloadsTemplate`,
  `DetailsAutoClose`), likewise byte-identical across repos.
- `src/app/globals.css` — Tailwind v4 imports + the custom DaisyUI
  `open-snap` light/dark themes.
- `public/` — `favicon.svg`/`logo.svg`/`og.svg` masters; `favicon.ico` and
  `og.png` rendered via `rsvg-convert` (regenerate, don't hand-edit).

## Conventions

- Keep `output: "export"` — no server features, API routes, or runtime data.
- `basePath`/`assetPrefix` are `/open.snap` in production builds; `next/link`
  and metadata handle it automatically, raw `<img src>` paths must include it
  (see the `LOGO` constant in `layout.tsx`).
- Themes are `data-theme="open-snap-light"`/`"open-snap-dark"` on `<html>`;
  the init script key (`open-snap-theme`) and `data-theme` names must stay in
  sync with `ThemeToggle`'s storage key and theme names.
- React + Tailwind CSS v4 + daisyUI 5; strict TypeScript; `@/*` path alias.
- Icons from `react-icons/pi` (Phosphor); dependencies pinned exactly.
- Unit tests use Vitest; v8 coverage thresholds ≥80% for statements, branches,
  functions and lines (currently ~100%).
- Conventional Commits (commitlint); run `pnpm format` before committing.
- The extension lives in `packages/extensions/browsers`; the release asset
  name on the downloads page (`open-snap-chromium.zip`) must match what the
  extension packaging and the CI `latest` release produce.

## Validation

`pnpm lint && pnpm typecheck && pnpm test && pnpm build` from this directory;
`pnpm build` must produce `out/`.
