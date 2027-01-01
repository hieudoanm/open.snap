# 11 — Deployment

## Extension artifacts

Local packaging (no store):

```bash
cd packages/extensions/browsers && make package   # vite -> typescript/dist/v3, zip -> download/
```

`packages/extensions/browsers/typescript/dist/v3/` loads unpacked at
`chrome://extensions`.
`packages/extensions/browsers/download/open-snap-chromium.zip` is the shareable
artifact. Icons regenerate via `pnpm --filter @open-snap/browser icons`
(`typescript/scripts/generate_icons.py`).

On macOS, `cd packages/extensions/browsers && make safari` refreshes the MV3
build, copies it into `swift/Resources`, builds `Open Snap.app` with Xcode, and
writes `download/open-snap-safari.zip`. This is an experimental packaging
scaffold only; Safari remains unsupported for captures until the missing capture
and download behavior have Safari-specific implementations.

## Landing → GitHub Pages

`packages/landing` is a Next.js static export with `basePath: /open.snap` in
production → `https://hieudoanm.github.io/open.snap/`.

CI on master push:

1. **Extension - Quality** (`ci-browsers-extensions.yaml`): typecheck, lint,
   format check, `test:coverage`, Vite build, zip packaging. A separate macOS
   job validates the experimental Safari package and uploads it as a temporary
   workflow artifact; it is not part of the supported release.
2. **Landing - Build** (`ci-landing.yaml`): typecheck, lint, test, `next build`
   → `packages/landing/out` uploaded as a Pages artifact.
3. **Landing - Deploy**: `actions/deploy-pages` (requires Pages enabled on the
   repo with "GitHub Actions" as the source).

## Requirements

- Repo pushed to `github.com/hieudoanm/open.snap` (currently local-only).
- Pages enabled: Settings → Pages → Source: GitHub Actions.
- Node `.nvmrc` 26.15.1, pnpm 12.31.0 (pinned in `packageManager`).

## Branding sync

After editing `assets/branding/svg/*`:

```bash
./assets/svg-to-png.sh   # regenerate PNG masters
./assets/sync-assets.sh  # copy into packages/landing/public + render ico/png
```
