# AGENTS.md — assets

Rules for working in `assets/`.

## Structure

- `branding/svg/*.svg` — canonical logo/favicon/square/Open Graph sources.
- `branding/png/` — generated output; never edit PNGs directly.
- `svg-to-png.sh`, `sync-assets.sh` — regeneration scripts.

## Commands

```bash
./assets/svg-to-png.sh   # regenerate PNGs (requires rsvg-convert)
./assets/sync-assets.sh  # sync branding into packages/landing/public/
```

## Conventions

- SVGs are the sources of truth. After editing an SVG, run `svg-to-png.sh`;
  run `sync-assets.sh` whenever the landing page consumes the asset.
- Keep the viewfinder glyph and teal `#0e7490` palette consistent with the
  landing themes (`open-snap-light`/`open-snap-dark` in
  `packages/landing/src/app/globals.css`).
- `og.svg` is 1200×630; `logo.svg` is 420×120 wordmark; `square.svg` is
  1024×1024; `favicon.svg` is 64×64.
- The mark must stay original — no stock camera icons or third-party trade
  dress.

## Validation

Regenerated PNGs are committed alongside the SVG change, and landing assets
are synchronized after `sync-assets.sh`.
