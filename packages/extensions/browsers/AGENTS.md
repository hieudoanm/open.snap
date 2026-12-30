# AGENTS.md — packages/extensions/browsers

Open Snap browser-extension workspace. `typescript/` contains the Chromium MV3
extension (`@open-snap/browser`) as a Vite + TypeScript package. `swift/`
contains the macOS SwiftUI host app and Safari web-extension packaging wrapper.

The supported capture runtime remains Chromium. Safari does not expose the
required `tabCapture` and `downloads` behavior, so the Swift wrapper is
currently a build/packaging scaffold rather than a supported functional port.

## Structure

- `typescript/` — WebExtension package, Vite build, tests, static assets and
  manifest.
- `typescript/src/background/index.ts` — service-worker entry point.
- `typescript/src/background/` — capture orchestration: job state machine,
  rate-limited `captureVisibleTab`, downloads, recording state.
- `typescript/src/content/index.ts` — content-script entry point.
- `typescript/src/content/` — page measurement, scrolling, lazy-content warming,
  fixed/sticky element hiding/restoring, and `widget.ts` (the floating
  shadow-DOM capture HUD: photo/video actions, format/quality/warm/scan-speed
  controls, status + progress).
- `typescript/src/offscreen/index.ts` — offscreen-document entry point.
- `typescript/src/offscreen/` — `stitcher.ts` (canvas tile compositing) and
  `recorder-manager.ts` (`MediaRecorder` lifecycle, audio re-routing).
- `typescript/src/shared/` — `messaging.ts` (typed runtime message protocol) and
  `capture-utils.ts` (filename/dimension helpers).
- `typescript/public/manifest/v3/manifest.json` — Chromium MV3 manifest.
- `typescript/public/offscreen.html`, `typescript/public/icons/` — static assets
  copied into the MV3 bundle.
- `typescript/src/**/__tests__/` — Vitest suites colocated with sources (jsdom,
  mocked chrome APIs).
- `typescript/scripts/generate_icons.py` — regenerates `public/icons/`.
- `typescript/dist/v3/` — assembled loadable Chromium extension (generated).
- `swift/` — SwiftUI host app, Safari web-extension handler and Xcode project.
- `swift/Resources/` — generated copy of `typescript/dist/v3`; do not edit it.
- `download/` — packaged browser artifacts: `open-snap-chromium.zip` and the
  experimental `open-snap-safari.zip` (generated).

Dependency direction is artifact-based:
`typescript/src → typescript/dist/v3 → download/open-snap-chromium.zip` for
Chromium, and `typescript/dist/v3 → swift/Resources → Open Snap.app` for the
Safari packaging scaffold.

## Commands

Run from `packages/extensions/browsers`:

```bash
make build          # vite entries + assemble typescript/dist/v3
make package        # build + zip/crx into download/
make zip            # package download/open-snap-chromium.zip
make safari         # macOS: build/package the experimental Safari wrapper
make icons          # regenerate toolbar PNGs
```

Or run inside `typescript/` / through `pnpm --filter @open-snap/browser`:

```bash
pnpm run typecheck  # tsc --noEmit (strict)
pnpm run test       # vitest
pnpm run test:coverage  # v8 coverage, >=80% thresholds
pnpm run lint       # eslint --fix (use lint:check in CI)
pnpm run format     # prettier
```

## Conventions

- Runtime code is dependency-free TypeScript; only Web Extension APIs are used.
  Do not add runtime npm dependencies.
- The toolbar action has no popup. Clicking it injects the content script, which
  mounts the floating capture widget.
- Offscreen documents only have `chrome.runtime` — all other extension APIs
  (`downloads`, `tabs`, `tabCapture`, `scripting`) stay in the service worker.
  Offscreen code mints blob object URLs; the worker downloads them.
- `getMediaStreamId` requires a user gesture — capture is initiated from real
  clicks on the in-page floating widget (page user activation), never
  programmatically.
- Full-page image capture is scroll-and-stitch (max 400 tiles, ~2 captures/sec
  due to Chrome's `captureVisibleTab` rate cap); full-page video is an automatic
  vertical scan, not simultaneous capture of offscreen pixels.
- Recording state is recoverable after service-worker restarts via the offscreen
  document's `location.hash === '#recording'` plus `chrome.storage`.
- Canvas output is capped (16000px max dimension, ~120M px max area) and
  downscaled beyond that.
- Keep the release artifact name `open-snap-chromium.zip` stable; the landing
  downloads page and release workflow link to it.
- Swift packaging consumes only `typescript/dist/v3`. Do not make Xcode depend
  on TypeScript sources, and do not edit generated `swift/Resources` files.
- `swift/project.yml` is the xcodegen source for the committed
  `OpenSnap.xcodeproj`; after editing it, regenerate with
  `xcodegen generate --spec project.yml --project .` from `swift/`.
- Do not advertise the Safari artifact as a supported capture surface until
  Safari-compatible capture and download implementations exist.

## Validation

`pnpm run typecheck && pnpm run lint:check && pnpm run test:coverage && make build`
from `typescript/` must be green, with coverage at least 80% on statements,
branches, functions and lines. Run `make safari` from
`packages/extensions/browsers` when `swift/` changes. Behavioral check: load
`typescript/dist/v3` unpacked and run all four widget actions on an HTTPS page.
