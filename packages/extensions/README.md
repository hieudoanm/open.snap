# packages/extensions — Open Snap browser extension

`@open.snap/browser` — Chromium MV3 extension (Vite + TypeScript + Vitest) for
visible/full-page screenshots and visible/full-page scan videos of web pages.
See `browsers/AGENTS.md` for details.

## Features

- **Visible screenshot** — `captureVisibleTab` of the current viewport.
- **Full-page screenshot** — scrolls/stitches the full page via canvas tile
  compositing in an offscreen document.
- **Visible/full-page scan videos** — `MediaRecorder` capture while the page
  auto-scrolls; fixed/sticky elements are hidden during capture and restored
  after.

## Layout

- `browsers/typescript/src/background/index.ts` — service-worker entry point.
- `browsers/typescript/src/content/index.ts` — content-script entry point.
- `browsers/typescript/src/offscreen/index.ts` — offscreen-document entry.
- `browsers/typescript/src/background/` — capture orchestration: job state
  machine, rate-limited `captureVisibleTab`, downloads, recording state.
- `browsers/typescript/src/content/` — page measurement, scrolling, lazy-content
  warming, fixed/sticky element hiding/restoring, floating widget.
- `browsers/typescript/src/offscreen/` — `stitcher.ts` (canvas tile compositing)
  and `recorder-manager.ts` (`MediaRecorder` lifecycle).
- `browsers/typescript/src/shared/` — typed runtime messages and capture utils.
- `browsers/typescript/dist/v3/` — generated loadable Chromium extension.
- `browsers/swift/` — SwiftUI/Safari packaging wrapper; `Resources/` is
  generated.
- `browsers/download/` — generated packaged artifacts.

## Commands

Run inside `browsers/` (or via `pnpm --filter @open.snap/browser` from root):

```bash
make build                              # vite -> typescript/dist/v3
make package                            # + download/open-snap-chromium.zip
make safari                             # macOS experimental Safari package
pnpm --filter @open.snap/browser test:coverage
pnpm --filter @open.snap/browser icons  # regenerate toolbar PNGs
```

## Conventions

- Runtime extension code stays dependency-free — no remote code, analytics, or
  telemetry; devDependencies (vite/typescript/vitest) are build-time only.
- Permissions stay minimal: `activeTab` plus explicit user action is intentional
  — do not add broad host permissions.
- Validate behavior by loading `typescript/dist/v3` at `chrome://extensions` and
  exercising all four floating-widget actions on a normal HTTPS page. The Safari
  package is a scaffold, not a supported capture runtime.
