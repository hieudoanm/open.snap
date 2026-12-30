# 04 — Architecture

## Repository layout

```text
open.snap/
├── packages/
│   ├── extensions/browsers/          # browser-extension workspace
│   │   ├── Makefile                  # delegates build/test/package ownership
│   │   ├── typescript/               # @open-snap/browser — Vite + TypeScript
│   │   │   ├── src/
│   │   │   │   ├── background/       # index.ts entry + service-worker orchestration
│   │   │   │   ├── content/          # index.ts entry + injected page helpers/widget
│   │   │   │   ├── offscreen/        # index.ts entry + canvas stitching/MediaRecorder
│   │   │   │   └── shared/           # types, messaging, capture utils
│   │   │   ├── public/               # MV3 manifest, icons, offscreen.html
│   │   │   └── dist/v3/              # generated loadable Chromium extension
│   │   ├── swift/                    # experimental SwiftUI/Safari wrapper
│   │   └── download/                 # generated zip/crx/Safari artifacts
│   └── landing/                      # @open-snap/landing — Next.js static site
├── crates/                           # native Rust capture core + CLI
├── packages/apps/cross/rune/       # native Rune desktop snapshot app
├── assets/                           # branding masters + sync scripts
├── docs/                             # this spec
└── .github/workflows/                # extension, landing, release, and Pages CI
```

Dependency direction is artifact-based:
`typescript/src → typescript/dist/v3 → download/open-snap-chromium.zip` for
Chromium, and `typescript/dist/v3 → swift/Resources → Open Snap.app` for the
experimental Safari packaging wrapper.

## Extension contexts

```text
toolbar action ──click──▶ background (service worker)
                              │ injects content script
                              ▼
                        content script
                        (floating widget, metrics,
                         scroll, hide fixed)
                              │
                              ▼ runtime messages
background (service worker) ─────────────▶ offscreen document
  chrome.tabs                               (canvas stitching,
  chrome.tabCapture                          MediaRecorder)
  chrome.scripting                                    │
  chrome.downloads ◀──────── object URLs ─────────────┘
```

- **`typescript/src/background/index.ts`** wires `chrome.*` APIs into the
  orchestrators and installs the runtime message handler.
- **`typescript/src/background/capture-orchestrator.ts`** — visible + full-page
  photo flows; owns `JobTracker` + `CaptureRateLimiter`.
- **`typescript/src/background/video-orchestrator.ts`** — visible + full-page
  video; spawns `runFullVideoScan` for mode `full`.
- **`typescript/src/background/jobs.ts`** — single-active-job invariant for
  captures and recordings.
- **`typescript/src/content/index.ts`** — content-script entry, message handler,
  page metrics host, and widget mounting.
- **`typescript/src/content/page-controller.ts`** — scroll/settle/metrics state
  machine used by both photo tiles and the video scan.
- **`typescript/src/content/fixed-elements.ts`** — hides repeated fixed/sticky
  elements after the first tile, restores afterwards.
- **`typescript/src/content/widget.ts`** — floating shadow-DOM capture HUD;
  there is no toolbar popup.
- **`typescript/src/offscreen/index.ts`** — offscreen-document entry and runtime
  message handler.
- **`typescript/src/offscreen/stitcher.ts`** — canvas tile compositor with
  downscale limits.
- **`typescript/src/offscreen/recorder-manager.ts`** — `getUserMedia` tab
  capture + `MediaRecorder` lifecycle, chunk collection, finalize/notify.
- **`typescript/src/shared/messaging.ts`** — promise wrappers over
  `runtime.sendMessage`/`tabs.sendMessage` plus the target-routed listener.

## Key flows

**Full-page photo**: widget → background `captureFullPhoto` → getActiveTab →
ensureOffscreen → injectContent → `capture-prepare` → optional `capture-warm` →
`prepare-stitch` → per-tile `capture-scroll` + `captureVisibleTab` +
`add-stitch-frame` → `finish-stitch` → `downloadObjectUrl` → `capture-restore`
(finally) → `finishCapture`.

**Full-page video**: widget → background `startVideo('full')` → streamId →
`start-recording` (offscreen) → `beginRecording`/persist/badge → async
`runFullVideoScan` (inject → `video-scan-prepare` → scroll loop at scanSpeed →
`video-scan-restore` → `stopVideoRecording`).

## Landing

`packages/landing` is a separate Next.js 16 static export (`output: 'export'`,
`basePath: /open.snap` in production) deployed to GitHub Pages — it has no
runtime coupling to the extension.
