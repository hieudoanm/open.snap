# 10 — Implementation Plan

## Done

- [x] MV3 manifest + popup UI (four actions, options, recording card)
- [x] Background orchestration: `JobTracker`, `CaptureRateLimiter`,
      `CaptureOrchestrator`, `VideoOrchestrator`
- [x] Content scripts: `PageCaptureController`, `FixedElementHider`
- [x] Offscreen: `Stitcher` (canvas compositor), `RecorderManager`
      (MediaRecorder lifecycle)
- [x] Shared: types, promise messaging, capture utils
- [x] Webpack build → `dist/` + `download/` zip; icon generation script
- [x] Unit tests: 115 tests, ~97% line coverage (≥80% enforced)
- [x] `packages/landing` marketing site + `/downloads`, static export
- [x] Branding pipeline (`assets/`), CI workflow, community files,
      husky/commitlint hooks

## In progress

- [ ] `src/entries/*` glue wiring `chrome.*` APIs into the orchestrators
      (files exist; integration coverage is manual)
- [ ] Chrome Web Store publishing decision (currently unpacked/zip only)

## Next

- [ ] End-to-end verification of all four captures in a real browser
      (signaling-level unit tests exist; no automated browser e2e yet)
- [ ] Recording-state badge/icon updates polish
- [ ] Optional: per-site capture presets, copy-to-clipboard instead of
      download-only
- [ ] Optional: Firefox/Safari feasibility spike (API gaps documented in
      `01-requirements.md`)
