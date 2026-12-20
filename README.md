# Open Snap

Open Snap is a Chromium browser extension for capturing web pages as images and
videos.

## Features

- **Visible-part picture** — capture exactly what is visible in the current tab.
- **Entire-page picture** — scroll through the page, capture viewport tiles, and
  stitch them into one PNG or JPEG.
- **Visible-part video** — record the current tab, including tab audio, until
  manually stopped.
- **Entire-page video** — record the tab while Open Snap automatically scans
  down the full page, then stops and saves the recording.
- PNG or JPEG output, optional lazy-content pre-scrolling, adjustable scan
  speed, automatic downloads, and recording state recovery after service-worker
  restarts.

## Browser support

The complete extension targets Chromium browsers with Manifest V3 and the
`tabCapture`/`offscreen` APIs: Chrome, Edge, Brave, Arc, and similar browsers
running Chromium 116 or newer.

Firefox and Safari do not currently expose the same silent tab-capture and
offscreen-document APIs. They are not supported by this build.

## Install for development

```bash
pnpm build
```

Then:

1. Open `chrome://extensions` in a Chromium browser.
2. Enable **Developer mode**.
3. Choose **Load unpacked**.
4. Select `dist/open-snap` from this repository.
5. Pin Open Snap and click its toolbar icon.

During development the repository root can also be loaded directly as an
unpacked extension.

## Usage

1. Open the page to capture.
2. Click the Open Snap toolbar icon.
3. Choose one of the four capture actions.
4. Keep the captured tab visible and active until the action finishes.
5. Files are saved below `Downloads/open-snap/`.

For visible videos, use **Stop recording** when finished. For full-page videos,
recording stops automatically at the bottom of the page; it can also be stopped
manually.

## How it works

- `background.js` orchestrates capture jobs, downloads, tab access, and state.
- `content.js` measures pages, scrolls them, warms lazy content, hides repeated
  fixed/sticky elements after the first image tile, and restores the page.
- `offscreen.js` stitches image tiles on a canvas and runs `MediaRecorder`.
  Offscreen documents only have access to `chrome.runtime`, so they mint blob
  URLs and the service worker performs downloads through `chrome.downloads`.
- `popup.js` provides the capture controls and live state.

Full-page pictures are necessarily viewport composites because
`chrome.tabs.captureVisibleTab` can only photograph visible pixels. Likewise,
an entire-page video is a video scan of the visible tab while scrolling; pixels
outside the viewport cannot be recorded simultaneously by the browser.

## Permissions

| Permission   | Why it is needed                                             |
| ------------ | ------------------------------------------------------------ |
| `activeTab`  | Capture and script only the tab explicitly opened by the user |
| `scripting`  | Inject the scrolling/measuring content script                 |
| `tabCapture` | Capture current-tab video and audio                           |
| `offscreen`  | Run canvas stitching and `MediaRecorder` outside the worker   |
| `downloads`  | Save images and videos to disk                                |
| `storage`    | Recover recording state if the service worker restarts        |

The extension does not request broad host permissions, use remote code, or send
capture data anywhere.

## Limits

- Browser-internal pages, the Chrome Web Store, extension pages, and some
  restricted pages cannot be scripted for full-page capture.
- Chrome caps `captureVisibleTab` at two calls per second, so long full-page
  screenshots can take time.
- Extremely tall pages are capped at 400 viewport tiles. Very large output is
  downscaled to stay within browser canvas limits.
- Fixed and sticky elements are shown in the first full-page image tile and
  hidden in later tiles so they do not repeat down the composite.
- Pages whose primary content scrolls inside a nested container, virtualized
  lists, and infinite feeds may not capture as expected.
- Full-page videos scan vertically at the left edge and are capped at five
  minutes.
- Video data is buffered in memory while recording; very long recordings can use
  substantial memory.

## Commands

```bash
pnpm check   # JavaScript syntax and extension file validation
pnpm build   # validate, copy runtime files, and produce download/open-snap-chromium.zip
pnpm icons   # regenerate PNG toolbar icons
```

No runtime or development npm dependencies are required.

## Website

`packages/landing` is the marketing and downloads site — a Next.js static
export deployed to GitHub Pages at
<https://hieudoanm.github.io/open.snap/> (`pnpm --filter @open-snap/landing
build` produces `packages/landing/out`).
