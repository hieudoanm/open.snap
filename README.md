# Open Snap

Open Snap is a Chromium browser extension for capturing web pages as images and
videos. The repository also contains a native macOS snapshot CLI and Rune
desktop app built on shared Rust capture primitives.

## Screenshots

| Extension widget                                                                        | Landing                                       |
| --------------------------------------------------------------------------------------- | --------------------------------------------- |
| ![Open Snap widget — visible/full-page pictures and scan videos](assets/demo/popup.png) | ![Open Snap landing](assets/demo/landing.png) |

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

## Repository layout

- `packages/extensions/browsers` — `@open-snap/browser`, the Chromium MV3
  extension workspace (`typescript/`: Vite + TypeScript + Vitest).
- `packages/landing` — `@open-snap/landing`, the marketing and downloads site
  (Next.js static export) deployed to GitHub Pages at
  <https://hieudoanm.github.io/open.snap/>.
- `crates/snap-core` — shared Rust capture modes, artifact metadata, and the
  macOS capture backend.
- `crates/snap-cli` — agent-friendly `snap` command-line client with JSON
  envelopes for snapshots and bounded video recordings.
- `packages/apps/desktop/rune` — standalone native Rust/Rune desktop app
  (`snap-desktop`) for interactive snapshots.

## Native CLI and desktop app

The Rust CLI captures macOS displays, precise rectangles, windows, or
interactively selected regions. `--json` emits a stable envelope intended for
scripts and AI agents; `--sidecar` also writes `<artifact>.json` metadata next
to the image or video.

```bash
cargo build -p snap-cli

./target/debug/snap snapshot --json --display 1 --sidecar
./target/debug/snap snapshot --json --region 0,0,800,600 --output /tmp/region.png
./target/debug/snap snapshot --json --selection
./target/debug/snap record --duration 5 --output /tmp/recording.mov --json
```

Run the native desktop GUI with:

```bash
cd packages/apps/desktop/rune
cargo run
```

macOS requires Screen Recording permission for the terminal or application that
launches `snap`/`snap-desktop`. Permission is granted in System Settings →
Privacy & Security → Screen Recording. The first implementation uses the system
`/usr/sbin/screencapture` backend; the core trait is structured so a future
ScreenCaptureKit backend can add lower-level frame and video capture without
changing callers.

## Browser support

The extension targets Chromium browsers with Manifest V3 and the
`tabCapture`/`offscreen` APIs: Chrome, Edge, Brave, Arc, and similar browsers
running Chromium 116 or newer.

Firefox and Safari do not currently expose the same silent tab-capture and
offscreen-document APIs. They are not supported by this build.

## Install for development

```bash
pnpm install
pnpm build
```

Then:

1. Open `chrome://extensions` in a Chromium browser.
2. Enable **Developer mode**.
3. Choose **Load unpacked**.
4. Select `packages/extensions/browsers/typescript/dist/v3` from this
   repository.
5. Pin Open Snap and click its toolbar icon.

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

- The service worker (`typescript/src/background/index.ts`) orchestrates capture
  jobs, downloads, tab access, and state.
- The content script (`typescript/src/content/index.ts`) measures pages, scrolls
  them, warms lazy content, hides repeated fixed/sticky elements after the first
  image tile, and restores the page.
- The offscreen document (`typescript/src/offscreen/index.ts`) stitches image
  tiles on a canvas and runs `MediaRecorder`. Offscreen documents only have
  access to `chrome.runtime`, so they mint blob URLs and the service worker
  performs downloads through `chrome.downloads`.
- Clicking the toolbar action injects the content script, which mounts a
  floating in-page widget (`typescript/src/content/widget.ts`) providing the
  capture controls and live state — the extension has no popup.

Full-page pictures are necessarily viewport composites because
`chrome.tabs.captureVisibleTab` can only photograph visible pixels. Likewise, an
entire-page video is a video scan of the visible tab while scrolling; pixels
outside the viewport cannot be recorded simultaneously by the browser.

## Permissions

| Permission   | Why it is needed                                              |
| ------------ | ------------------------------------------------------------- |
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
pnpm install                                      # install workspace dependencies
pnpm build                                        # build all packages (extension dist + landing site)
pnpm typecheck                                    # typecheck all packages
pnpm test                                         # run all tests
pnpm --filter @open-snap/browser test:coverage    # extension tests with coverage (>=80%)
pnpm --filter @open-snap/browser icons            # regenerate PNG toolbar icons

cargo test --workspace                             # Rust core/CLI tests
cargo run -p snap-cli -- doctor --json             # inspect native capture support
cargo run -p snap-cli -- snapshot --help           # native snapshot CLI
cd packages/apps/desktop/rune && cargo test        # desktop app tests
```

The extension build writes the loadable bundle to
`packages/extensions/browsers/typescript/dist/v3`. Run
`cd packages/extensions/browsers && make package` to write
`download/open-snap-chromium.zip`.
