# AGENTS.md — packages/extensions/browsers

`@open-snap/browser` — Chromium MV3 extension (TypeScript) capturing
visible/full-page screenshots and visible/full-page scan videos.

## Structure

- `src/entries/` — the three webpack entry points: `background.ts` (service
  worker), `content.ts` (injected page helper), `offscreen.ts` (offscreen
  document). There is no popup — clicking the toolbar action injects the content
  script, which mounts the floating capture widget.
- `src/background/` — capture orchestration: job state machine, rate-limited
  `captureVisibleTab`, downloads, recording state.
- `src/content/` — page measurement, scrolling, lazy-content warming,
  fixed/sticky element hiding/restoring, and `widget.ts` (the floating
  shadow-DOM capture HUD: photo/video actions, format/quality/warm/scan-speed
  controls, status + progress).
- `src/offscreen/` — `stitcher.ts` (canvas tile compositing) and
  `recorder-manager.ts` (`MediaRecorder` lifecycle, audio re-routing).
- `src/shared/` — `messaging.ts` (typed runtime message protocol) and
  `capture-utils.ts` (filename/dimension helpers).
- `public/` — static assets copied verbatim into the bundle: `manifest.json`,
  `offscreen.html`, `icons/`.
- `src/**/__tests__/` — Vitest suites colocated with sources (jsdom, mocked
  chrome APIs).
- `scripts/package.mjs` — validates the bundle and zips it;
  `scripts/generate_icons.py` regenerates `public/icons/`.

## Commands

```bash
pnpm build           # webpack -> dist/open-snap + download/open-snap-chromium.zip
pnpm typecheck       # tsc --noEmit
pnpm test            # vitest run
pnpm test:coverage   # v8 coverage, well above the 80% requirement
pnpm icons           # regenerate public/icons PNGs (python3, no deps)
```

## Conventions

- Runtime code is dependency-free TypeScript; only Web Extension APIs are used.
  Do not add runtime npm dependencies.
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

## Validation

`pnpm typecheck && pnpm test:coverage && pnpm build` — all green, coverage

> = 80% on statements/branches/functions/lines. Behavioral check: load
> `dist/open-snap` unpacked and run all four widget actions on an HTTPS page.
