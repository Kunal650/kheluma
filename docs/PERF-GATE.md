# Kheluma — Performance / Accessibility Gate (Tasks 29, 64, 65)

Re-measured 2026-12-28 (Wave 5, Task 64) from the files on disk
(Node `gzipSync` level 9, per-file sums). Board:
**Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 107/100,000 PASS.**

## Budgets vs measured

| Gate | Budget | Measured | Verdict |
| --- | ---: | ---: | --- |
| Editor app shell (index + styles + manifest + icons + sw + all `src/*.js`, raw) | ≤ 1.50 MiB | 604.3 KiB (39.3%, Wave 6) | PASS |
| Editor shell regression cap, raw (`SHELL_REGRESSION_BUDGETS.raw`) | ≤ 760 KiB | 698.3 KiB (91.9%, headroom 61.7 KiB, Wave 7 ke 7 naye module) | PASS |
| Editor app shell, gzip sum | ≤ 270 KiB regression cap | 238.0 KiB (88.1%, headroom 32.0 KiB, Wave 7) | PASS |
| Single-file HTML export, demo game | ≤ 160 KiB regression gate (≤ 2.00 MiB product cap) | 104.4 KiB, gzip 30.0 KiB | PASS |
| Single-file HTML export, largest template (Bazaar) | ≤ 160 KiB regression gate | 106.4 KiB, gzip 30.2 KiB | PASS |
| Export external requests | 0 | 0 (no `http(s)://` in output, tested) | PASS |
| Share link length, demo / templates | warn > 8,000 chars | 1,561 / 1,802–2,146 chars | PASS |
| Sim step cost (Node, 36,000 ticks, demo game) | — | 0.009 ms/tick | info only |

Shell detail: text files (index/styles/manifest/icon.svg/sw/`src/*.js`)
502.9 KiB raw / 162.8 KiB gzip-sum; PNG icons add 16.3 KiB raw
(icon-192 + icon-512). Largest editor files: `src/validator.js`
64.3 KiB, `src/rules.js` 44.8 KiB, `src/exporter.js` 43.1 KiB,
`src/sim.js` 31.2 KiB, `src/app.js` 30.9 KiB. The regression caps in
`src/perf.js` (`SHELL_REGRESSION_BUDGETS`, ~15% headroom over measured)
are enforced by `test/perf-wave5.test.js` against the files on disk on
every test run, alongside the 1.5 MiB product ceiling in `BUDGETS`;
`test/wave1-final.test.js` and `test/export-regression.test.js`
(160 KiB per export) keep their existing gates unchanged.

## Frame budget (60 fps = 16.7 ms)

Planning estimate (`FRAME_BUDGET_MS` / `FRAME_BUDGET_SPLIT_MS` in
`src/perf.js`, slices sum to 16.6 ms ≤ 16.7 ms, tested) — **not** a
device measurement:

| Slice | Budget | Basis |
| --- | ---: | --- |
| Sim (fixed 1/60 steps, `app.js` accumulator) | 2.0 ms | Node measured 0.009 ms/tick on the dev machine; huge margin, but Node ≠ phone |
| Render (canvas draw, DPR capped at 2) | 8.0 ms | Estimate only — canvas cost on a low-end phone is UNTESTED |
| Input + layout (touch/keys, DOM status) | 3.0 ms | Estimate only |
| Headroom (GC, compositing, slower CPUs) | 3.6 ms | Reserve |

The accumulator clamps catch-up at 0.1 s, so a slow frame drops time
instead of spiralling; at 30 fps two sim steps run per frame, still
inside the sim slice on paper. Whether a ₹10k/2GB phone actually
holds 60 fps (or 30 fps) is **UNTESTED** — no real-device FPS number
exists yet, and none is claimed.

## Accessibility checks

- Contrast (WCAG ratios, `checkContrast(UI_PALETTE_PAIRS)`, all AA):
  body 14.92, button 15.75, selected button 11.59, primary button 5.35
  (darkened from 3.41 during this gate), touch button 13.20, card 14.28.
- Touch targets: buttons/selects/text inputs ≥48px, touch controls
  ≥64px tall, feedback rating labels ≥48×48px (CSS, tested in
  `test/mobile-wave5.test.js`).
- Keyboard path: all controls are native buttons/selects/inputs with
  `:focus-visible` outline; gameplay arrows/WASD + Space.
- 320px layout (Task 65 audit): fluid canvas (`width:100%`, aspect
  kept), wrapping toolbars/groups, QR SVG and media capped at
  `max-width:100%`, long words wrap, no fixed width over 320px without
  a cap (CSS-parsed in tests). This is a static CSS audit — a real
  320px phone render is **UNTESTED**, same for Devanagari at small
  sizes on a real device.

## Honest limits

- **No real low-end phone measurement yet (UNTESTED).** The 30fps
  low-end profile is NOT proven: Node sim timing (0.009 ms/tick) says
  nothing about canvas rendering on a ₹10k/2GB phone. Real-device
  FPS + 320px render + airplane-mode PWA reload + IndexedDB
  persistence checks are owed before the pilot and before any
  "works offline on your phone" claim is treated as proven.
- Gzip figures are per-file sums, not a served bundle measurement;
  GitHub Pages compression of the real responses is unmeasured.
- Shell size grew since Task 29 (288.9 KiB then, 604.3 KiB Wave 6) as
  waves added modules; still 39.3% of the 1.5 MiB ceiling, and
  the 760 KiB regression cap exists so further growth is noticed.
