# AGENTS.md — open.snap

Chromium MV3 extension for visible/full-page screenshots and visible/full-page
scan videos, a Next.js landing site, and native macOS Rust capture surfaces.
pnpm workspace, Node >= 20; Rust workspace, rust-version 1.89.

## Structure

- `packages/extensions/browsers` — `@open-snap/browser`, the Chromium MV3
  extension workspace (`typescript/`: Vite + TypeScript + Vitest; `swift/`:
  experimental Safari packaging wrapper). See its `AGENTS.md`.
- `packages/landing/` — `@open-snap/landing`, Next.js static export
  marketing/downloads site deployed to GitHub Pages at
  `https://hieudoanm.github.io/open.snap/` (`basePath: "/open.snap"`). See its
  `AGENTS.md`.
- `crates/snap-core/` — shared Rust capture modes, capture target/options,
  artifact metadata, and macOS `/usr/sbin/screencapture` backend.
- `crates/snap-cli/` — thin agent-friendly `snap` command-line shell over
  `snap-core`; snapshot and bounded video commands emit stable JSON with
  `--json`.
- `packages/apps/cross/rune/` — standalone native Rust/Rune desktop app
  (`snap-desktop`), outside the root Cargo workspace.
- `assets/` — branding SVG sources and asset sync scripts.

## Commands

```bash
pnpm install
pnpm build        # -r build across the workspace
pnpm typecheck    # -r typecheck
pnpm test         # -r test
pnpm --filter @open-snap/browser test:coverage   # extension coverage (>=80%)
pnpm --filter @open-snap/browser icons           # regenerate toolbar PNGs

cargo fmt --all -- --check                       # workspace Rust formatting
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
cargo run -p snap-cli -- doctor --json

cd packages/apps/cross/rune
cargo fmt -- --check
cargo clippy --all-targets -- -D warnings
cargo test
```

## Conventions

- Runtime extension code stays dependency-free — no remote code, analytics, or
  telemetry; devDependencies (vite/typescript/vitest) are build-time only.
- Do not add broad host permissions. `activeTab` plus explicit user action is
  intentional.
- Conventional Commits (commitlint enforced via husky).
- Rust dependencies are pinned exactly; update them deliberately.
- `snap-cli` and the Rune desktop are thin shells; shared capture semantics and
  backend behavior belong in `snap-core`.
- Native capture currently targets macOS through `/usr/sbin/screencapture`.
  callers must handle missing Screen Recording permission as a normal runtime
  failure, not as a build failure.

## Validation

`pnpm typecheck` + `pnpm test` + `pnpm build` green, plus workspace and Rune
cargo fmt/clippy/test when Rust surfaces change. For behavioral validation, load
`packages/extensions/browsers/typescript/dist/v3` at `chrome://extensions` and
click the toolbar action and test all four widget actions on a normal HTTPS
page. Run `make -C packages/extensions/browsers safari` when the Swift wrapper
changes.
