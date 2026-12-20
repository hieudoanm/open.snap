# 07 — UI/UX Design

## Popup (`public/popup.html` + `popup.css` + `popup.js`)

Compact toolbar card (~360 px):

- Header with mark + "Open Snap".
- Four action buttons: visible picture, entire-page picture, visible video,
  entire-page video.
- Options row: PNG/JPEG toggle + quality slider (images); warm-toggle
  (full-page image); scan-speed slider (full-page video).
- Recording card: elapsed `m:ss`, stop button, filename preview.

States: idle / capturing (progress `done/total` for full-photo) /
recording / error toast. All controls disable while a job runs.

## Landing (`packages/landing`)

Next.js App Router, static export, daisyUI themes
`open-snap-light`/`open-snap-dark` (teal `#0e7490` primary), Inter font,
`open-snap-theme` localStorage key.

- `/` — hero ("Snap any page. Record any tab."), four feature cards,
  3-step install guide, privacy note, CTA to `/downloads`.
- `/downloads` — install-from-source and packaged-zip instructions,
  Chromium 116+ requirement.
- Shared chrome: `SiteHeader`/`SiteFooter` in
  `src/components/marketing.tsx`; `not-found`/`error` routes; sitemap +
  robots/humans/llms txt.

## Accessibility & conventions

- Semantic landmarks, `aria-hidden` on decorative icons, keyboard-operable
  popup controls.
- Tabular numerals for timers/progress; no layout shift on state change.
- Landing follows the sibling-repo conventions: pinned deps, `@/*` alias,
  Vitest ≥80% coverage thresholds, `e2e/screenshots.mjs` for visual
  captures.
