# 06 — API Specification

Module surfaces under `packages/extensions/browsers/typescript/src/`.

## `shared/capture-utils.ts`

| Function                               | Contract                                                                                                  |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `sanitizeFilenamePart(value)`          | Strip `<>:"/\|?*` + control chars, collapse whitespace to `-`, trim `-.`, cap 70 chars; fallback `'page'` |
| `timestamp(date?)`                     | `YYYY-MM-DD-HH-MM-SS` zero-padded local time                                                              |
| `buildFilename(tab, kind, ext, date?)` | `open-snap/<kind>-<title>-<ts>.<ext>`                                                                     |
| `approximateDataUrlBytes(dataUrl)`     | `floor(base64Len * 3 / 4)`                                                                                |
| `axisPositions(maximum, viewportSize)` | Step grid `[0, v, 2v, …]` clamped to `maximum`; `[0]` when `maximum <= 0`                                 |
| `clampQuality(value)`                  | `Number(value) ‖ 0.92`, clamped `[0.5, 1]`                                                                |
| `clampScanSpeed(value)`                | `Number(value) ‖ 650`, clamped `[200, 1600]`                                                              |
| `formatBytes(bytes?)`                  | `''` for non-finite; `N KB` under 1 MiB else `N.N MB`                                                     |
| `formatElapsed(startedAt?, now?)`      | `''` without start; `m:ss`, clamped ≥ 0                                                                   |

## `shared/messaging.ts`

- `sendRuntimeMessage(message, runtime?, chromeLike?)` →
  `Promise<ExtensionResponse>`; rejects on `chrome.runtime.lastError` or
  `!response.ok`.
- `sendTabMessage(tabId, message, tabs?, chromeLike?)` → same, injects
  `target: 'content'`.
- `installRuntimeMessageHandler(target, handler)` → registers a
  `chrome.runtime.onMessage` listener; returns `true` (async response) for
  matching targets, resolves `{ ok: true, ...result }` or
  `{ ok: false, error }`.

## `background/jobs.ts` — `JobTracker`

`assertIdleForCapture()`, `beginCapture(job)`, `updateCapture(done)`,
`finishCapture()`, `beginRecording(job)`, `finishRecording()`,
`restoreRecording(job)`, `matchesRecording(id)`, getters `capture` / `recording`
(defensive copies).

## `background/rate-limiter.ts` — `CaptureRateLimiter`

`wait()` sleeps the remainder of `intervalMs` (default 520) since `mark()`;
injectable `now`/`sleep` for tests.

## `background/capture-orchestrator.ts` — `CaptureOrchestrator`

Constructor: `(deps: CaptureDependencies, jobs: JobTracker, rateLimiter?)`.
`MAX_FULL_PAGE_TILES = 400`.

- `captureVisiblePhoto(options)` → `Promise<DownloadedFile>`
- `captureFullPhoto(options)` → `Promise<StitchResult & { message }>`

`CaptureDependencies` (all injected): `getActiveTab`, `assertTabStillActive`,
`captureVisibleTab`, `downloadObjectUrl`, `ensureOffscreen`, `sendOffscreen`,
`injectContent`, `sendContent`.

## `background/video-orchestrator.ts` — `VideoOrchestrator`

Constructor:
`(deps: VideoDependencies, jobs: JobTracker, maxScanDurationMs = 5 min)`.

- `startVideo(mode, options)` → `{ job, message }`
- `stopVideoRecording(expectedId?, cause?)` →
  `RecordingResult & { message, alreadyStopped? }`
- `finishExternallyEndedRecording({ error?, result? })` → `RecordingResult`

`VideoDependencies` adds `getMediaStreamId`, `persistRecordingJob`,
`updateRecordingBadge`, `randomId`, `now`, `sleep`.

## `content/page-controller.ts` — `PageCaptureController`

Host-injected (`PageControllerHost`) scroll/metrics/settle primitives. Methods:
`prepareCapture`, `warmCapture`, `scrollForCapture`, `restoreCapture`,
`prepareVideoScan`, `scrollVideoScan`, `restoreVideoScan` — each returns
`{ metrics, … }`.

## `content/fixed-elements.ts` — `FixedElementHider`

`hide(viewportWidth, viewportHeight)` → count hidden; `restore()`;
`hiddenCount`. Skips elements with `areaRatio > 0.85`, `display:none`,
`visibility:hidden`, or zero-size rects; preserves original visibility +
priority.

## `offscreen/stitcher.ts` — `Stitcher`

`prepare({width,height,viewportWidth,viewportHeight,format?,quality?})`,
`addFrame({dataUrl,x?,y?})` → `{frames, canvasWidth, canvasHeight}`, `finish()`
→ stitch result object, `cancel()`. Limits: `MAX_CANVAS_DIMENSION = 16000`,
`MAX_CANVAS_AREA = 120_000_000`.

## `offscreen/recorder-manager.ts` — `RecorderManager`

`start({streamId, filename?, videoBitsPerSecond?})` → `{started, mimeType}`;
`stop()` → `Promise<RecordingResult>`. Mime candidates: `vp9,opus` → `vp8,opus`
→ `video/webm`; default bitrate 8 Mbps, audio 128 kbps, 1 s timeslice.
