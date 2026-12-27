# snap-cli

Agent-friendly Open Snap command-line client.

```bash
cargo run -p snap-cli -- doctor --json
cargo run -p snap-cli -- snapshot --json --display 1 --sidecar
cargo run -p snap-cli -- snapshot --json --region 0,0,800,600 --output /tmp/region.png
cargo run -p snap-cli -- snapshot --json --selection
cargo run -p snap-cli -- record --duration 5 --output /tmp/recording.mov --json
```

Every command accepts `--json` and prints a stable envelope with
`schema_version`, `ok`, `command`, and either `data` or a structured `error`;
command-line usage errors are also JSON when `--json` is present. Successful
snapshot/record data is the same artifact object written to optional
`<artifact>.json` sidecars: path, media type, bytes, pixel dimensions when
available, target, capture time, backend, and sidecar path. Error objects have
stable `kind` and `message` fields plus an optional recovery `hint`.

Exit status is `0` for success, `1` for capture/backend failures, and `2` for
usage errors or interactive cancellation. `doctor --json` lists supported
snapshot/video targets, formats, and permission requirements. Video targets are
non-interactive displays, exact regions, or window IDs because `screencapture`
does not support interactive video selection. macOS Screen Recording permission
is required for real captures.
