# Open Snap browser extension

Chromium MV3 extension for visible/full-page screenshots and visible/full-page
scan videos. The TypeScript implementation lives in `typescript/`; the assembled
extension is `typescript/dist/v3` and the packaged artifact is
`download/open-snap-chromium.zip`.

Firefox and Safari are not currently supported capture targets because Open Snap
depends on Chromium-only `tabCapture` and download behavior. `swift/` contains
an experimental Safari packaging scaffold for future compatibility work; it is
not a functional Safari port.

## Development

```bash
make build          # vite entries + assemble typescript/dist/v3
make package        # + zip/crx in download/
make safari         # macOS: build/package the experimental Safari wrapper
make test-coverage  # vitest with >=80% coverage thresholds
make lint-check     # eslint
```

Load `typescript/dist/v3` unpacked at `chrome://extensions` after `make build`.
Clicking the toolbar action injects the floating in-page capture widget; there
is no toolbar popup. `make safari` copies `typescript/dist/v3` into
`swift/Resources`, builds `Open Snap.app` with Xcode, and writes
`download/open-snap-safari.zip`.

See `AGENTS.md` for the maintainer contract.
