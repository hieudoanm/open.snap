# @open-snap/landing

Marketing site for [Open Snap](https://github.com/hieudoanm/open.snap) — the
Chromium MV3 extension for visible/full-page screenshots and tab videos.
Next.js 16 static export deployed to GitHub Pages at
`https://hieudoanm.github.io/open.snap/` (`basePath: "/open.snap"` in
production).

## Commands

```bash
pnpm install
pnpm dev            # dev server on :3000
pnpm build          # static export -> out/
pnpm lint
pnpm typecheck
pnpm test           # vitest + v8 coverage (80% thresholds)
pnpm e2e:screenshots
```

## Structure

- `src/app/` — App Router routes: `/` (marketing) and `/downloads`
- `src/components/marketing.tsx` — header, hero-adjacent sections, footer
- `src/lib/paths.ts` — `BASE` path prefix helper
- `src/app/globals.css` — Tailwind v4 + daisyUI `open-snap-light`/`dark` themes
- `public/` — SVG masters + rendered `favicon.ico`/`og.png` (rsvg-convert)

## Conventions

- Static export only — no API routes or server features.
- Theme key `open-snap-theme` in localStorage, `data-theme` on `<html>`.
- Icons from `react-icons/pi`; content stays in components, not config files.
