# 11 — Deployment

## Extension artifacts

Local packaging (no store):

```bash
pnpm --filter @open-snap/browser build   # webpack -> dist/, zip -> download/
```

`dist/open-snap/` (or the repo root for the dependency-free layout) loads
unpacked at `chrome://extensions`. `download/open-snap-chromium.zip` is the
shareable artifact. Icons regenerate via `pnpm --filter @open-snap/browser
icons` (`scripts/generate_icons.py`).

## Landing → GitHub Pages

`packages/landing` is a Next.js static export with
`basePath: /open.snap` in production → `https://hieudoanm.github.io/open.snap/`.

CI (`.github/workflows/ci.yaml`) on master push:

1. **Extension - Quality**: typecheck, `test:coverage`, webpack build.
2. **Landing - Build**: typecheck, lint, test, `next build` →
   `packages/landing/out` uploaded as a Pages artifact.
3. **Landing - Deploy**: `actions/deploy-pages` (requires Pages enabled on
   the repo with "GitHub Actions" as the source).

## Requirements

- Repo pushed to `github.com/hieudoanm/open.snap` (currently local-only).
- Pages enabled: Settings → Pages → Source: GitHub Actions.
- Node `.nvmrc` 26.15.1, pnpm 12.28.0 (pinned in `packageManager`).

## Branding sync

After editing `assets/branding/svg/*`:

```bash
./assets/svg-to-png.sh   # regenerate PNG masters
./assets/sync-assets.sh  # copy into packages/landing/public + render ico/png
```
