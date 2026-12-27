# snap-rune

Native Rust/Rune desktop app for Open Snap snapshots. It exposes display,
interactive selection, interactive window, and precise region capture through
`snap-core`, writes timestamped artifacts and optional JSON sidecars, and shows
the resulting artifact metadata in the UI.

```bash
cargo run
cargo test
cargo run -- --snap /tmp/open-snap-rune.png   # headless visual render in debug builds
```

The binary is `snap-desktop`. macOS Screen Recording permission is required for
real captures.
