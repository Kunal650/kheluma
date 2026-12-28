# Kheluma — Performance / Accessibility Gate (Task 29)

Measured 2026-12-28 by the coordinator from the files on disk
(`src/perf.js` helpers + Node measurement script). Board:
**Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 50/100,000 PASS.**

## Budgets vs measured

| Gate | Budget | Measured | Verdict |
| --- | ---: | ---: | --- |
| Editor app shell (index + styles + manifest + icon + sw + all `src/*.js`, raw) | ≤ 1.50 MiB | 288.9 KiB (18.8%) | PASS |
| Editor app shell, gzip sum | ≤ 1.50 MiB target | 96.9 KiB | PASS |
| Single-file HTML export, demo game | ≤ 2.00 MiB | 121.3 KiB (5.9%), gzip 35.7 KiB | PASS |
| Single-file HTML export, largest template (Bazaar) | ≤ 2.00 MiB | 123.2 KiB | PASS |
| Export external requests | 0 | 0 (no `http(s)://` in output, tested) | PASS |
| Share link length, demo / templates | warn > 8,000 chars | 1,553 / 1,770–2,113 chars | PASS |
| Sim step cost (Node, 3,600 ticks) | — | 0.023 ms/tick | info only |

Largest editor files: `src/validator.js` 32.8 KiB, `src/exporter.js`
24.2 KiB, `src/sim.js` 23.9 KiB, `src/rules.js` 23.5 KiB, `src/app.js`
23.1 KiB. Full per-file table is reproducible with `measureBundle()` +
`bundleTableMarkdown()` from `src/perf.js`; `test/wave1-final.test.js`
re-checks the budgets against the files on disk on every test run.

## Accessibility checks

- Contrast (WCAG ratios, `checkContrast(UI_PALETTE_PAIRS)`, all AA):
  body 14.92, button 15.75, selected button 11.59, primary button 5.35
  (darkened from 3.41 during this gate), touch button 13.20, card 14.28.
- Touch targets: buttons ≥48px, touch controls ≥64px tall (CSS, tested).
- Keyboard path: all controls are native buttons/selects/inputs with
  `:focus-visible` outline; gameplay arrows/WASD + Space.
- 360px layout: fluid canvas, wrapping toolbars, Hindi default UI;
  Devanagari at small sizes is covered by string/layout tests, not by a
  real-device screenshot yet.

## Honest limits

- **No real low-end phone measurement yet.** The 30fps low-end profile is
  NOT proven: Node sim timing (0.023 ms/tick) says nothing about canvas
  rendering on a ₹10k/2GB phone. Real-device FPS + airplane-mode PWA
  reload + IndexedDB persistence checks are owed before the pilot and
  before any "works offline on your phone" claim is treated as proven.
- Gzip figures are per-file sums, not a served bundle measurement.
