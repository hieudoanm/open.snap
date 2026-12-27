# AGENTS.md — crates/snap-cli

Thin Open Snap command-line shell over `snap-core`.

## Rules

- Keep command behavior thin and testable; shared capture semantics belong in
  `snap-core`.
- User-facing command examples should use the `snap` binary.
- Keep `--json` output stable and machine-readable. Print successful JSON to
  stdout and structured JSON errors to stdout as well, with a nonzero process
  exit status; do not mix human diagnostics into JSON output.
- Interactive cancellation uses exit status 2. Other capture failures use 1.

## Validation

```bash
cargo run -p snap-cli -- modes
cargo run -p snap-cli -- doctor --json
cargo test -p snap-cli
cargo clippy -p snap-cli --all-targets -- -D warnings
```
