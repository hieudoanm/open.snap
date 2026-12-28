# 05 — Data Model

All types live in `packages/extensions/browsers/typescript/src/shared/types.ts`.

## Domain types

```ts
type ImageFormat = 'png' | 'jpeg';
type VideoMode = 'visible' | 'full';

interface ImageOptions {
  format?: ImageFormat;
  quality?: number;
  warm?: boolean;
}
interface VideoOptions {
  scanSpeed?: number;
  videoBitsPerSecond?: number;
}

interface PageMetrics {
  x: number;
  y: number; // current scroll
  width: number;
  height: number; // page content size
  viewportWidth: number;
  viewportHeight: number;
  maxX: number;
  maxY: number; // scrollable maximums
  devicePixelRatio: number;
}

interface CaptureJob {
  // active full-photo job
  kind: 'full-photo';
  tabId: number;
  startedAt: number;
  done: number;
  total: number;
}

interface RecordingJob {
  // active/persisted recording
  id: string;
  mode: VideoMode;
  tabId: number;
  title: string;
  startedAt: number;
  scanSpeed: number;
  mimeType?: string;
  filename: string;
}
```

Result types: `DownloadedFile`, `StitchResult` (adds `downscaled`, `frames`),
`RecordingResult`, `BrowserTabLike`, `ExtensionResponse`
(`{ ok, error?, ... }`).

## Message protocol

All extension messages are `Record<string, unknown>` with a `type` or `target`
discriminator; responses use `ExtensionResponse`.

**Popup/background → offscreen** (`sendOffscreen`): `blob-url-from-data-url`,
`prepare-stitch`, `add-stitch-frame`, `finish-stitch`, `cancel-stitch`,
`start-recording`, `stop-recording`.

**Background → content** (`sendContent`, auto-tagged `target: 'content'`):
`capture-prepare`, `capture-warm`, `capture-scroll` `{x,y,hideFixed}`,
`capture-restore`, `video-scan-prepare`, `video-scan-scroll` `{x,y}`,
`video-scan-restore`.

**Runtime messages** are routed by `installRuntimeMessageHandler(target, …)`;
non-matching targets return `false` (no async response).

## Persisted state

`chrome.storage` holds the active `RecordingJob | null` (via
`persistRecordingJob`) so badge and popup state survive service-worker restarts.
No other persistence — captures are ephemeral downloads.

## Invariants

- At most one `CaptureJob` and one `RecordingJob` at a time (`JobTracker`).
- `axisPositions` always ends at the page maximum; tile index 0 keeps fixed
  elements visible, later tiles hide them.
- `RecordingJob.id` guards the full-page scan loop and stop requests
  (`matchesRecording`).
