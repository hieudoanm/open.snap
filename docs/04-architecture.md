# 04 — Architecture

## Repository layout

```text
open.snap/
├── packages/
│   ├── extensions/browsers/   # @open-snap/browser — the extension
│   │   ├── src/
│   │   │   ├── background/    # service-worker orchestration
│   │   │   ├── content/       # injected page helpers
│   │   │   ├── offscreen/     # canvas stitching + MediaRecorder
│   │   │   ├── shared/        # types, messaging, capture utils
│   │   │   └── entries/       # webpack entry points
│   │   ├── public/            # manifest.json, popup, icons, offscreen.html
│   │   └── test/              # vitest suites (mirrors src/)
│   └── landing/               # @open-snap/landing — Next.js static site
├── assets/                    # branding masters + sync scripts
├── docs/                      # this spec
└── .github/workflows/ci.yaml  # extension + landing CI, Pages deploy
```

## Extension contexts

```
popup ──runtime.sendMessage──▶ background (service worker)
                                    │
                    ┌───────────────┼────────────────┐
                    ▼               ▼                ▼
              chrome.tabs      chrome.offscreen   chrome.downloads
              .captureVisibleTab  (canvas/         (save files)
              .sendMessage        MediaRecorder)
                    │               ▲
                    ▼               │ runtime messages
              content script ───────┘
              (metrics, scroll, hide fixed)
```

- **`src/entries/background.ts`** wires `chrome.*` APIs into the
  orchestrators and installs the runtime message handler.
- **`src/background/capture-orchestrator.ts`** — visible + full-page photo
  flows; owns `JobTracker` + `CaptureRateLimiter`.
- **`src/background/video-orchestrator.ts`** — visible + full-page video;
  spawns `runFullVideoScan` for mode `full`.
- **`src/background/jobs.ts`** — single-active-job invariant for captures
  and recordings.
- **`src/content/page-controller.ts`** — scroll/settle/metrics state machine
  used by both photo tiles and the video scan.
- **`src/content/fixed-elements.ts`** — hides repeated fixed/sticky elements
  after the first tile, restores afterwards.
- **`src/offscreen/stitcher.ts`** — canvas tile compositor with downscale
  limits.
- **`src/offscreen/recorder-manager.ts`** — `getUserMedia` tab capture +
  `MediaRecorder` lifecycle, chunk collection, finalize/notify.
- **`src/shared/messaging.ts`** — promise wrappers over
  `runtime.sendMessage`/`tabs.sendMessage` plus the target-routed listener.

## Key flows

**Full-page photo**: popup → `captureFullPhoto` → getActiveTab →
ensureOffscreen → injectContent → `capture-prepare` → optional
`capture-warm` → `prepare-stitch` → per-tile `capture-scroll` +
`captureVisibleTab` + `add-stitch-frame` → `finish-stitch` →
`downloadObjectUrl` → `capture-restore` (finally) → `finishCapture`.

**Full-page video**: `startVideo('full')` → streamId → `start-recording`
(offscreen) → `beginRecording`/persist/badge → async `runFullVideoScan`
(inject → `video-scan-prepare` → scroll loop at scanSpeed →
`video-scan-restore` → `stopVideoRecording`).

## Landing

`packages/landing` is a separate Next.js 16 static export (`output:
'export'`, `basePath: /open.snap` in production) deployed to GitHub Pages —
it has no runtime coupling to the extension.
