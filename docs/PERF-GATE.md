# Kheluma — Performance / Accessibility Gate (Tasks 29, 64, 65, 131)

Re-measured 2026-12-29 (Wave 59 integration re-naap; pehle Wave 58 integration re-naap, pehle Wave 57 integration re-naap, pehle Wave 56 integration re-naap, pehle Wave 55 integration re-naap, pehle Wave 54 integration re-naap, pehle Wave 53 integration re-naap, pehle Wave 52 integration re-naap, pehle Wave 51 integration re-naap, pehle Wave 50 integration re-naap, Wave 49 integration re-naap, Wave 48 integration-fix re-naap, Wave 47 integration re-naap, Wave 46 integration re-naap, Wave 45 Task 290 sweep, Wave 44 integration re-naap, Wave 43 Task 280 sweep, Wave 42 integration re-naap, Wave 41 Task 270 sweep, Wave 40 integration re-naap, Wave 39 Task 260 sweep, pehle Wave 38 integration re-naap, Wave 37 Task 250 sweep, Wave 35 Task 240 sweep, Task 230/220 sweep, Task 131 shell shrink) from the files on disk
(Node `gzipSync` level 9, per-file sums). Board:
**Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 357/100,000 PASS.**

## Budgets vs measured

| Gate | Budget | Measured | Verdict |
| --- | ---: | ---: | --- |
| Editor app shell total (index + styles + manifest + icons + sw + `src/*.js` minus pilot-page modules, raw) | ≤ 1.50 MiB | 868.9 KiB (Wave 59 re-naap) | PASS |
| Initial shell regression cap, raw (`SHELL_REGRESSION_BUDGETS.raw`; total minus lazy modules) | ≤ 700 KiB | 598.6 KiB (Wave 59 re-naap; Task 171 lazy split ke baad) | PASS |
| Initial shell, gzip sum | ≤ 220 KiB regression cap | 177.7 KiB (Wave 59 re-naap; gzip cap 220 KiB barkarar) | PASS |
| Total shell incl. lazy (`SHELL_TOTAL_RAW_BUDGET`) | ≤ 920 KiB (Wave 18 boss decision) | 868.9 KiB (headroom 51.1 KiB, Wave 59 re-naap; cap nahi badhaya) | PASS |
| Single-file HTML export, demo game | ≤ 160 KiB regression gate (≤ 2.00 MiB product cap) | 91.5 KiB, sabse bada template 93.5 KiB (Wave 59 re-naap; demo 93,651 B, largest 95,738 B — pin 106 KiB nahi badhaya, pin se 12,806 B neeche; Wave 30 Task 211 shrink par 89.2 KiB tha — docs/EXPORT-RUNTIME-SHRINK-WAVE30.md) | PASS |
| Single-file HTML export, largest template (pahadi-rasta) | ≤ 160 KiB regression gate | 93.5 KiB (Wave 59 re-naap; Wave 30 shrink par 91.3 KiB tha) | PASS |
| Export external requests | 0 | 0 (no `http(s)://` in output, tested) | PASS |
| Share link length, demo / templates | warn > 8,000 chars | 784 / 849–1,482 chars (Task 182 compression, Wave 28 +2; sab QR-fit) | PASS |
| Sim step cost (Node, 36,000 ticks, demo game) | — | 0.009 ms/tick | info only |

Shell detail (Task 131; lazy list Wave 35 Task 240 sweep mein poori
ki gayi): kam-use modules `exporter`, `feedback`, `help-overlay`,
`qr`, `thumbnail`, `validator`, `backup-reminder`, `share-card`,
`templates`, `tutorial-levels`, `remix` — kul 11
(`LAZY_SHELL_MODULES` in `tools/perf.js`) `src/app.js` mein static
import nahi hote — apne button
ya band help-details par dynamic `import()` se lazy load hote hain,
isliye initial shell (page khulte hi load/parse) 598.6 KiB raw /
177.7 KiB gzip-sum hai, 700 KiB cap ke neeche (Task 171 re-tighten). Lazy modules service
worker precache mein rehte hain taaki offline bhi milein; load fail ho
to handler Hindi status dikhata hai. Total (initial + lazy) 868.9 KiB
par 920 KiB cap hai (Wave 18), taaki growth lazy mein chhup na sake. Largest
initial-shell files (Wave 59 naap): `src/app.js` 88.2 KiB,
`src/share.js` 52.8 KiB, `src/rules.js` 39.3 KiB,
`src/sim.js` 38.2 KiB, `src/error-messages.js` 36.8 KiB,
`src/strings.js` 25.3 KiB (validator/templates ab lazy
hain). The regression caps in `tools/perf.js`
(`SHELL_REGRESSION_BUDGETS` + `SHELL_TOTAL_RAW_BUDGET`) are enforced
by `test/perf-wave5.test.js` against the files on disk on every test
run (lazy wiring test samet: static import wapas aaya to fail),
alongside the 1.5 MiB product ceiling in `BUDGETS`;
`test/wave1-final.test.js` and `test/export-regression.test.js`
(160 KiB per export) keep their existing gates unchanged.

## Frame budget (60 fps = 16.7 ms)

Planning estimate (`FRAME_BUDGET_MS` / `FRAME_BUDGET_SPLIT_MS` in
`tools/perf.js`, slices sum to 16.6 ms ≤ 16.7 ms, tested) — **not** a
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
- Shell size grew since Task 29 (288.9 KiB then, ~816 KiB Wave 13) as
  waves added modules; Task 171 lazy split + shrink se initial shell 598.6 KiB
  (700 KiB cap ke neeche) hai, lekin total 868.9 KiB ab bhi bada hai —
  920 KiB total cap aur 700 KiB initial cap dono growth ko notice
  karne ke liye hain. Lazy load ka asal phone par fayda (parse time)
  UNTESTED hai; sirf byte size measured hai.
