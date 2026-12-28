# 12 — Operations

## Commands

```bash
pnpm install              # workspace install (also runs husky prepare)
pnpm typecheck            # tsc --noEmit across packages
pnpm lint                 # eslint across packages (extension uses --fix)
pnpm test                 # vitest across packages
pnpm test:coverage        # vitest --coverage (80% thresholds)
pnpm build                # -r build: vite extension + next export
pnpm format               # prettier --write

pnpm --filter @open-snap/browser build|test:coverage|icons
pnpm --filter @open-snap/landing dev|build|test|lint|e2e:screenshots
```

## Git hooks

- `.husky/pre-commit` → `pnpm exec lint-staged` (prettier on staged web/doc
  files).
- `.husky/commit-msg` → `pnpm exec commitlint` (Conventional Commits; config in
  `commitlint.config.mjs`).

## Troubleshooting

- **Coverage gate fails**: thresholds are global per package; add tests under
  `src/**/__tests__` (extension and landing).
- **`chrome.*` undefined in tests**: inject dependencies — orchestrators and
  managers take all browser APIs as constructor args; only
  `installRuntimeMessageHandler` touches the `chrome` global (stubbed via
  `vi.stubGlobal`).
- **Full-page capture rejects "too large"**: page exceeds 400 tiles
  (`MAX_FULL_PAGE_TILES`); reduce viewport or capture sections manually.
- **Recording won't start**: `tabCapture` requires a user gesture — always
  trigger from a real floating-widget click, never programmatically.
- **Service worker restart mid-recording**: persisted `RecordingJob` restores
  badge/state; `finishExternallyEndedRecording` reconciles the offscreen side.
- **`dist/v3` load errors**: run `pnpm --filter @open-snap/browser build` first;
  check `chrome://extensions` errors panel for manifest issues.

## Conventions

- Conventional Commits; no AI attribution trailers.
- Runtime extension code stays dependency-free — no new runtime deps.
- `activeTab`-only permissions; no broad host access.
- Offscreen documents: `chrome.runtime` only; downloads happen in the service
  worker via object URLs.
- SVGs in `assets/` are canonical; regenerate PNG/ICO, never hand-edit.
- Update `docs/` when behavior, architecture, or operations change.
