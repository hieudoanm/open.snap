# 03 — User Stories

## US-1 Take a quick screenshot

As a user, I click the Open Snap toolbar icon on any page and choose
"Visible picture" so I get a PNG of exactly what I see, saved to
`Downloads/open-snap/` without opening devtools.

_Acceptance_: file downloads with a timestamped name; works on HTTPS pages;
fails gracefully on restricted pages (chrome://, Web Store).

## US-2 Archive a long article

As a user, I choose "Entire-page picture" with warm enabled so lazy-loaded
images load before capture, producing one tall image of the whole page.

_Acceptance_: scroll position and fixed elements are restored afterwards;
pages over 400 tiles are rejected with a clear error; capture survives
mid-run failures (stitch cancelled, page restored).

## US-3 Record a tab demo

As a user, I start "Visible video" to capture the tab with its audio, then
press Stop when done.

_Acceptance_: WebM saved on stop; recording badge updates; if the service
worker restarts mid-recording, state is recovered and the recording can
still be stopped.

## US-4 Record a full-page walkthrough

As a user, I start "Entire-page video"; Open Snap scrolls the page at my
chosen speed while recording and stops automatically at the bottom.

_Acceptance_: scan capped at 5 minutes; restore happens on stop, error, or
external end; only one job runs at a time.

## US-5 Install without a store

As a user, I clone the repo, run `pnpm build`, and load `dist/` unpacked —
or download the packaged zip — with no npm runtime dependencies.

_Acceptance_: `pnpm check`/`pnpm build` succeed on a clean checkout;
`chrome://extensions` loads the folder without errors.
