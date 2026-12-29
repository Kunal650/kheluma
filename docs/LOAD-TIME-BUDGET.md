# Kheluma — Editor Load-Time Budget (Wave 23, Task 176)

Measured 2026-12-29 (Wave 59 integration re-naap; pehle Wave 58 integration re-naap, pehle Wave 57 integration re-naap, pehle Wave 56 integration re-naap, pehle Wave 55 integration re-naap, pehle Wave 54 integration re-naap, pehle Wave 53 integration re-naap, pehle Wave 52 integration re-naap, pehle Wave 51 integration re-naap, Wave 50 integration re-naap, Wave 49 integration re-naap, Wave 48 integration-fix re-naap, Wave 47 integration re-naap, Wave 46 integration re-naap, Wave 45 Task 290 sweep, Wave 44 integration re-naap, Wave 43 Task 280 sweep, Wave 42 integration re-naap, Wave 41 Task 270 sweep, Wave 40 integration re-naap, Wave 39 Task 260 sweep, pehle Wave 38 integration re-naap, Wave 37 Task 250 sweep, Wave 35 Task 240 sweep, Task 230 sweep),
pehle Wave 23 Task 176) from the files on disk by
`test/load-time-budget.test.mjs` (Node `gzipSync` level 9, per-file
sums). This is a byte/request budget, **not** a device timing claim:
real-phone load time is **UNTESTED** (neeche "Honest limits").

## Kya naapa gaya

Browser editor ko jaise boot karta hai, waisa hi naap:

1. `index.html` ke boot resources parse karo — `<link>` stylesheet /
   manifest / icon aur har `<script src>` (canonical/og/meta URLs aur
   `<a href>` boot load nahi hain, gine nahi jaate; inline script
   `index.html` ke bytes mein hi hai).
2. Entry script (`src/app.js`) se static import graph walk karo.
   Dynamic `import()` follow nahi hota — woh modules apne button par
   baad mein aate hain.
3. Stylesheet ke `@import` / `url()` sub-resources bhi gine jaate
   hain (aaj `styles.css` mein ek bhi nahi hai).

Jaan-boojh kar bahar: `sw.js` (boot ke baad register hota hai;
precache alag background cost hai, `test/perf-wave5.test.js` ka shell
cap use ginata hai) aur manifest-only icons (`icon-512.png` install/og
ke liye fetch hota hai, editor boot ke liye nahi).

## Measured vs budget

| Gate | Budget | Measured (2026-12-29) | Verdict |
| --- | ---: | ---: | --- |
| Initial load, raw | ≤ 650 KiB | 584,126 B (570.4 KiB) | PASS |
| Initial load, gzip-sum | ≤ 195 KiB | 167,296 B (163.4 KiB) | PASS |
| Initial requests (files) | ≤ 40 requests | 38 requests | PASS |
| Import-graph depth | ≤ 8 edges | 7 edges | PASS |
| External boot resources | 0 | 0 | PASS |
| Lazy modules in boot graph | 0 | 0 of 11 | PASS |

Budget = measured + ~10% headroom, rounded. Test ye bhi assert karta
hai ki budget measured se 20% se zyada upar drift na ho — shrink ho to
budget re-tighten karo, growth ho to lazy-load/shrink karo, budget
chupke se mat badhao.

Boot set: `index.html` + `styles.css` + `manifest.webmanifest` +
`icon.svg` + `icon-192.png` + 33 modules (`src/app.js` aur uske static
imports). Sabse bade: `src/app.js` 90,343 B, `src/share.js` 54,117 B,
`src/rules.js` 40,289 B, `src/sim.js` 39,087 B. Sabse lambi import chain (7 edges):
`app → landing → share → transfer → schema → rules → signboard →
strings` — ye boot waterfall ki sequential discovery depth hai, isliye
budget mein hai.

Lazy modules (`LAZY_SHELL_MODULES` in `tools/perf.js`: exporter,
feedback, help-overlay, qr, thumbnail, validator, backup-reminder,
share-card, templates, tutorial-levels, remix) boot graph mein nahi
hain. `src/scorecard-tally.js` aur `src/verify.js` bhi nahi hain —
woh doosre pages ke modules hain, editor boot par load nahi hote.

## Perf-wave5 gate se fark

`test/perf-wave5.test.js` hardcoded file list ginata hai (index +
styles + manifest + icons + sw + saare `src/*.js` minus lazy; initial
shell cap 700 KiB raw / 220 KiB gzip, total cap 920 KiB). Woh gate
`index.html` mein naya `<script>`/`<link>` judna nahi dekh sakta, aur
boot par kabhi load na hone wale src files bhi ginata hai. Ye test
asal boot set naapta hai, isliye dono saath chalte hain: shell cap
total growth rokta hai, load-time budget boot growth, request count aur
waterfall depth rokta hai. Lazy static-import guard perf-wave5 mein
pehle se hai (Task 131/171) — yahan duplicate nahi hai; yahan sirf ye
check hai ki koi lazy module `index.html` ke boot graph se reachable
na ho (seedha `<script>` wiring wala hole bhi band).

## Honest limits

- **Real phone par load time UNTESTED hai.** Koi ₹10k/2GB phone, slow
  4G/3G, ya cold-cache timing measured nahi hai, aur koi number claim
  nahi kiya ja raha. Bytes/requests/depth sirf proxy hain — asal
  parse + execute time phone CPU par alag hoga.
- Gzip figures per-file sums hain, served response measurement nahi;
  GitHub Pages asal mein kya compression bhejta hai, unmeasured hai.
- Service worker precache ka background download (lazy modules samet)
  is budget mein nahi hai; pehli visit ke baad offline boot SW cache
  se hota hai, uski timing bhi UNTESTED hai.
- Numbers 2026-12-29 ke snapshot hain; waves ke saath files badalti
  hain. Live number test diagnostic mein hai:
  `node --test test/load-time-budget.test.mjs`.
