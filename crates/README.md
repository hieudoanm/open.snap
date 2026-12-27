# crates

Rust workspace crates shared by Open Snap clients.

- `snap-core` — capture modes, capture target/options, artifact metadata, and
  the macOS capture backend.
- `snap-cli` — thin agent-friendly command-line shell over `snap-core`.

Run workspace commands from the repository root:

```bash
cargo test --workspace
cargo clippy --workspace --all-targets -- -D warnings
cargo run -p snap-cli -- snapshot --help
```
