# 01 — Requirements

## Functional requirements

### FR-1 Visible screenshot

- Given the active tab, capture the visible viewport as PNG (default) or
  JPEG with selectable quality (clamped 0.5–1, default 0.92).
- Save via `chrome.downloads` as `open-snap/visible-photo-<title>-<ts>.<ext>`.

### FR-2 Full-page screenshot

- Measure page metrics via the content script (`capture-prepare`),
  optionally warm lazy content (`capture-warm`), then iterate an
  `axisPositions` grid of viewport tiles.
- Scroll via `capture-scroll`, capture each tile with
  `captureVisibleTab`, stitch on an offscreen canvas, download the result.
- Reject pages exceeding `MAX_FULL_PAGE_TILES` (400) tiles.
- Always restore scroll position and fixed elements afterwards
  (`capture-restore`), even on failure.

### FR-3 Visible video

- Acquire a `chrome.tabCapture` media stream id, start `MediaRecorder` in
  the offscreen document, record until the user stops or the track ends.

### FR-4 Full-page video

- Same recording pipeline plus a content-script vertical scan
  (`video-scan-prepare`/`scroll`/`restore`) that scrolls the page at
  `scanSpeed` px/s (clamped 200–1600, default 650) for up to
  `MAX_SCAN_DURATION_MS` (5 min), then auto-stops.

### FR-5 Popup UI

- Show the four actions, live recording state, elapsed time, and stop
  control; reflect state across popup reopen and service-worker restart.

## Non-functional requirements

- **NFR-1 Privacy**: no remote code, analytics, telemetry, or broad host
  permissions.
- **NFR-2 Rate limiting**: `captureVisibleTab` calls are throttled to one
  per ~520 ms (Chrome caps at 2/s).
- **NFR-3 Memory bounds**: video buffered in memory; full-page scan capped
  at 5 minutes; stitched canvas capped at 16 000 px per side / 120 Mpx.
- **NFR-4 Offline**: the extension and landing work fully offline.
- **NFR-5 Compatibility**: Chromium 116+ (MV3 `tabCapture`/`offscreen`).

## Out of scope

- Firefox/Safari builds, accounts/sync, server-side processing, editing
  captured media, Chrome Web Store publishing (currently source install).
