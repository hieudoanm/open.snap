# 08 — Tech Stack

## Extension (`@open-snap/browser`)

- TypeScript (strict), ES modules.
- Vite library-mode IIFE builds; entry points are `src/background/index.ts`,
  `src/content/index.ts`, and `src/offscreen/index.ts`.
- Chrome extension APIs only at runtime — zero runtime npm dependencies.
- Vitest 5 + jsdom + v8 coverage (≥80% thresholds).

## Landing (`@open-snap/landing`)

- Next.js 16 (App Router) static export, React 19, Tailwind CSS v4, daisyUI 5,
  `react-icons` (Phosphor).
- `@tailwindcss/turbopack`, ESLint `eslint-config-next`, Prettier + tailwind
  plugin.
- Vitest + Testing Library + v8 coverage (≥80%).
- Playwright for `e2e/screenshots.mjs`.

## Workspace & tooling

- pnpm workspaces (`pnpm-workspace.yaml`), Node ≥20 (`.nvmrc` 26.15.1).
- Husky 9 + lint-staged 17 + commitlint 21 (Conventional Commits).
- Prettier 3.10.3; dependencies pinned exactly.
- GitHub Actions: `actions/checkout@v7`, `pnpm/action-setup@v6`,
  `actions/setup-node@v7`, `actions/upload-pages-artifact@v5`,
  `actions/deploy-pages@v5`.
- Branding: `rsvg-convert` (librsvg) + ImageMagick for PNG/ICO renders.

## Why these choices

- Dependency-free extension runtime keeps the MV3 audit surface minimal and the
  unpacked load instant.
- Static-export landing matches the GitHub Pages deployment model used across
  the portfolio.
