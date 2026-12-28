# 09 — Testing Strategy

## Unit tests (vitest)

`packages/extensions/browsers/typescript/src/**/__tests__/` colocates tests with
sources — currently 137 tests covering:

- `shared/capture-utils` — filename sanitizing, axis positions, clamps,
  formatting (16 tests).
- `shared/messaging` — promise wrappers, `lastError` paths, handler routing
  incl. non-Error rejections.
- `background/jobs` + `rate-limiter` — job state machine, interval math.
- `background/capture-orchestrator` — visible photo, full-photo stitch loop
  (warm, tile cap, mid-capture failure, restore-in-finally, jpeg).
- `background/video-orchestrator` — start/stop/external-end, scan loop,
  interruption causes, id mismatch (`alreadyStopped`).
- `content/fixed-elements` + `page-controller` — jsdom layout mocks,
  scroll/settle sequencing, restore paths.
- `offscreen/stitcher` — canvas init, downscale limits, jpeg fill,
  encode-failure, cancel.
- `offscreen/recorder-manager` — getUserMedia constraints, mime selection, chunk
  finalize, error/track-ended paths.

Current coverage: ~97% statements, ~90% branches, ~91% functions, ~98% lines.
Thresholds enforced at 80% via `vitest.config.mts`.

`packages/landing` tests render routes/metadata/layout via
`renderToStaticMarkup` plus `paths` env-branch coverage — 100%.

## Manual validation

1. `pnpm --filter @open-snap/browser build` → load
   `packages/extensions/browsers/typescript/dist/v3/` unpacked at
   `chrome://extensions`.
2. On a normal HTTPS page click the toolbar action and exercise all four
   floating-widget actions; verify files land in `Downloads/open-snap/` and the
   page is restored afterwards.
3. `pnpm --filter @open-snap/landing e2e:screenshots` after a production build
   for visual regression captures.

## CI

`.github/workflows/ci-browsers-extensions.yaml` runs extension typecheck, lint,
format check, coverage, build, and packaging on every push/PR.
`.github/workflows/ci-landing.yaml` runs landing typecheck/lint/test/build;
Pages deploy only on master pushes.
