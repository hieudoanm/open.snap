# AGENTS.md — packages/apps/cross/rune

Native Rust/Rune desktop snapshot app. Package `snap-rune`; binary
`snap-desktop`.

## Conventions

- Rune and rune-kit stay pinned to the same reviewed git revision; update both
  together deliberately.
- This crate is standalone rather than a root workspace member because the
  framework is git-pinned and heavy to build.
- Keep capture semantics in `snap-core`; this crate must remain a thin UI shell.
  `src/capture.rs` only orchestrates worker lifecycle, window hiding/restoring,
  and opening output paths.
- `src/state.rs` owns presentation state, `src/view.rs` owns the Rune tree and
  `src/theme.rs` owns visual tokens.
- Dynamic sibling elements in Rune views need stable `.key(...)` values; debug
  builds report unkeyed sibling identity reuse.

## Validation

```bash
cargo fmt -- --check
cargo clippy --all-targets -- -D warnings
cargo test
cargo build
cargo run -- --snap /tmp/open-snap-rune.png   # headless visual smoke render
python3 e2e/capture.py                          # themed screenshot set into e2e/screenshots/
```
