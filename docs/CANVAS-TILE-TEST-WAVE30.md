# Canvas Tile Test — Wave 30 Task 212

Wave 29 Task 208 ke `canvasTile` fix (canvas size se mapping,
`tileLineInBounds` clip, NaN ignore) ke aage ki jaanch.
Nayi file: `test/canvas-tile-more.test.mjs` (13 test).
Wave 29 ki `test/editor-drag-gap.test.mjs` waisi hi rakhi hai.

## Kya cover kiya

- **Har level size** — chhota 20×12, beech 32×14, bada 48×16:
  dikhai dene wale kone ke tile (tile-beech + andar ke chaaro kone),
  bada far corner (47,15) pan ke baad, level ke bahar sky tap/drag
  kuch na kare, wrap na ho.
- **CSS size vs backing size** — backing 1024×448 sthir; CSS rect
  phone 360×157.5, aadha, dugna, fractional offset, non-uniform
  (x/y sikuda) — relative tap har baar wahi tile. Pure
  (`tileAtScreen`) aur app (fake-DOM boot) dono par.
- **Kinare / fractional / negative / overflow** — boundary par agla
  tile, −0.001 → −1, −32.001 → −2, canvas ke theek bahar 1024 → 32,
  ±1e9 coords, NaN/Infinity/string/null par `null` (crash nahi),
  negative se andar drag kinare tak poora, wrap nahi.
- **Zoom/pan/pinch** — 1.5×/2.25×/3× round-trip tile identity,
  pan-mode drag ke baad paint khiski jagah par, pinch 2× dono
  move-order mein, pinch + khiskana.
- **devicePixelRatio sim** — DPR 1/1.5/2/2.625/3 par backing
  1024×448 hi rehta hai (app sirf `dataset.dpr` cap 2 par set
  karta hai), tile mapping wahi.
- **Drag har disha** — 8 compass + shallow/steep (ulta bhi), ek
  tez move: tile ginti `max(|dx|,|dy|)+1`, 8-connected, gap nahi.

## Mile asal bug (teeno FIXED, regression test ke saath)

- **J. Border mapping** — canvas par 3px border hai;
  `getBoundingClientRect()` border samet deta hai par drawing
  content box mein hoti hai. Phone sim (CSS 336) mein dikhai tile
  (0,0) ki tap (1,0) aur (31,12) ki tap (30,12) rangti thi.
  Fix: `src/app.js` mein `canvasRect()` content-box rect deta hai
  (`clientLeft/clientTop` + `clientWidth/clientHeight`); ajeeb DOM
  par purana rect fallback. `canvasTile`, pinch aur pan delta
  teeno wahi rect use karte hain.
- **K. Resize ke baad pan atka** — bade level par zoom+pan kinare
  tak karke level chhota karne par pan purani jagah rehta tha:
  view khaali aasmaan, beech tap kahin nahi lagti thi. Fix:
  resize aur naya game (`adoptGame`) par `clampZoomToGame()` pan
  ko naye level ke andar kheenchta hai, scale waisa hi.
- **L. Pinch center drift** — har move par incremental pan lagta
  tha; ungliyan ek-ek karke move hoti hain, isliye scale badalte
  hue center drift ho jaata tha (aakhri finger position wahi, par
  beech tile (16,7) ki jagah (15,7) ke neeche). Fix: gesture-start
  snapshot (zoom + center) se hisaab, bounds clamp sirf aakhir
  mein — move ke order se farak nahi padta.

## Sach

Real phone / asal ungli **UNTESTED** hai — ye fake-DOM sim aur
pure-maths test hain. Border wala hisaab asli CSS (3px border,
border-box) par aadharit hai, par asal device par tap karke
verify nahi hua. Users 0, revenue ₹0.
