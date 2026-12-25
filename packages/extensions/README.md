# packages/extensions — Open Snap browser extension

`@open-snap/browser` — Chromium MV3 extension (TypeScript, webpack, Vitest)
for visible/full-page screenshots and visible/full-page scan videos of web
pages. See `browsers/AGENTS.md` for details.

## Features

- **Visible screenshot** — `captureVisibleTab` of the current viewport.
- **Full-page screenshot** — scrolls/stitches the full page via canvas tile
  compositing in an offscreen document.
- **Visible/full-page scan videos** — `MediaRecorder` capture while the page
  auto-scrolls; fixed/sticky elements are hidden during capture and restored
  after.

## Layout

- `browsers/src/entries/` — four webpack entry points: `background.ts`
  (service worker), `content.ts` (injected page helper), `offscreen.ts`
  (offscreen document), `popup.ts` (toolbar UI)
- `browsers/src/background/` — capture orchestration: job state machine,
  rate-limited `captureVisibleTab`, downloads, recording state
- `browsers/src/content/` — page measurement, scrolling, lazy-content
  warming, fixed/sticky element hiding/restoring
- `browsers/src/offscreen/` — `stitcher.ts` (canvas tile compositing) and
  `recorder-manager.ts` (`MediaRecorder` lifecycle, audio re-routing)
- `browsers/src/shared/` — `messaging.ts` typed runtime message protocol

## Commands

Run inside `browsers/` (or via `pnpm --filter @open-snap/browser` from root):

```bash
pnpm typecheck && pnpm test:coverage   # >=80% coverage threshold
pnpm build                             # webpack -> dist/open-snap
pnpm icons                             # regenerate toolbar PNGs
```

## Conventions

- Runtime extension code stays dependency-free — no remote code, analytics,
  or telemetry; devDependencies (webpack/typescript/vitest) are build-time
  only.
- Permissions stay minimal: `activeTab` plus explicit user action is
  intentional — do not add broad host permissions.
- Validate behavior by loading `dist/open-snap` at `chrome://extensions` and
  exercising all four popup actions on a normal HTTPS page.
