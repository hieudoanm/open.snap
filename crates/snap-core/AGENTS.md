# AGENTS.md — crates/snap-core

Shared Open Snap capture model and backend primitives.

## Rules

- Keep this crate dependency-light, deterministic and free of network or UI
  framework dependencies.
- Capture-mode semantics are the product contract; changes need tests.
- Browser-extension orchestration stays in TypeScript until native capture
  behavior is intentionally moved here.
- Platform capture behavior belongs behind `CaptureBackend`; CLI and GUI callers
  must not shell out to capture tools themselves.
- Artifact JSON field names and the `type`/`mode` tagged representations are
  agent-facing compatibility surfaces. Treat renames as breaking changes.

## Validation

```bash
cargo test -p snap-core
cargo clippy -p snap-core --all-targets -- -D warnings
cargo fmt -p snap-core -- --check
```
