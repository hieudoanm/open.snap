# 02 — Features

## Capture actions

| Action              | Output            | Notes                                  |
| ------------------- | ----------------- | -------------------------------------- |
| Visible picture     | PNG/JPEG still    | quality slider; instant                |
| Entire-page picture | stitched PNG/JPEG | optional lazy-load pre-scroll ("warm") |
| Visible video       | WebM + tab audio  | manual stop; survives SW restart       |
| Entire-page video   | WebM scan video   | auto stop at page bottom or 5 min cap  |

## Behavioral details

- **Filename scheme**: `open-snap/<kind>-<sanitized-title>-<UTC ts>.<ext>`
  under `Downloads/open-snap/`; titles are stripped of illegal characters
  and capped at 70 chars.
- **Tile grid**: `axisPositions` steps by viewport size and always includes
  the page maximum; tiles beyond index 0 pass `hideFixed` so repeated
  fixed/sticky chrome is hidden in later tiles.
- **Stitching**: first frame initializes the canvas; scale is derived from
  captured-image vs viewport ratio and downscaled to fit canvas limits.
  JPEG output gets a white background fill.
- **Recording state**: the active `RecordingJob` is persisted via
  `chrome.storage` so a service-worker restart can resume badge/UI state;
  `finishExternallyEndedRecording` reconciles recordings ended while the
  worker was down.
- **Glare safety**: only one capture or recording at a time
  (`JobTracker`); `startingVideo` guards concurrent starts.
- **Rate limiting**: visible captures wait out a 520 ms minimum interval
  between `captureVisibleTab` calls.

## Popup

Four action buttons, format/quality controls, warm-toggle for full-page
images, scan-speed control for full-page video, live recording card with
elapsed time and stop button.
