# Export Shrink — Wave 55 (Task 336)

> **Wave 57 sweep note:** CSS prune ke aur kinare Wave 56
> Task 341 mein band hue (`docs/EXPORT-CSS-WAVE56.md`):
> functional-pseudo editor rule, comment compound, @layer
> dedup, @keyframes takraav, escape scan. Neeche likha
> shell headroom pin fail, degraded test fail aur export
> naap integration se pehle ki haalat hai — Wave 55/56
> integration ho gaya, headroom pin ke andar aaya aur
> export pin se baarah KiB se zyada neeche hai (cap/pin
> nahi badhaya); current naap `docs/PERF-GATE.md` ke
> Wave 56 re-naap mein hai. Real phone ab bhi UNTESTED
> hai. Ye doc us samay ka record hai.

Pin **106 KiB (108,544 B) bilkul nahi badhaya**, cap bhi waisa hi.
Sirf `src/exporter.js` chhua; board/ledger/README/CHANGELOG/index/
strings/sw coordinator ke paas rahe. Real phone **UNTESTED** —
naap Node export + fake-DOM boot se hai, asal phone par nahi.

## Naap (hi export, asal styles.css + sfx ke saath)

| Case | Pehle | Baad mein |
| --- | ---: | ---: |
| demo | 104,259 B | **91,570 B** |
| largest template (pahadi-rasta) | 106,346 B | **93,657 B** |
| pin se headroom (largest) | 2,198 B | **14,887 B** |
| `<style>` hissa | 14,972 B | **2,523 B** |

Note: task shuru par demo 103,060 B / largest 105,147 B naapa tha;
kaam ke dauraan concurrent waves (Task 337 sfx guard aadi) ki
growth se edit shuru tak demo 104,259 B / largest 106,346 B ho
gaya tha. Shrink edit-shuru wali haalat se **12,689 B** hai.
External requests har case mein **0**, koi URL nahi.
En demo 90,619 B / largest 92,706 B, hinglish demo 90,963 B /
largest 93,050 B (baad mein).

## Kya shrink kiya (sab `src/exporter.js` mein)

1. **CSS editor-selector prune** (~12,449 B) — export player ke
   DOM mein editor-only selector kabhi match nahi hote: body par
   `cb-safe`/`playing` class lagti hi nahi, dynamic HTML sirf
   touch-controls + signboard-card hai, aur `select`/`input`/`a`/
   `li`/`h2`/`img`/`svg` jaise element player mein hain hi nahi.
   Sirf jaane-pehchane editor naam (toolbar, palette, landing,
   template-*, skeleton-*, share-*, rules, feedback, tutorial,
   verify-*, *-banner aadi) girte hain; selector-list mein sirf
   dead entry girti hai, player entry rehti hai. Anjaan/custom
   selector (`.a`, `#aabbcc`, `:not(...)`, escape wala) fail-safe
   waisa hi rehta hai; CSS nesting, `url(...)` wali CSS aur
   unbalanced CSS par prune lagta hi nahi. `@media print` ke
   player rule (`#touch` chhupana samet), reduced-motion,
   `:focus-visible` sab bache. `@keyframes skeleton-shimmer`
   gira (sirf editor skeleton use karta tha). Ek jaisi duplicate
   rule ki pehli copy bhi girti hai (baad wali cascade jeet-ti
   hai). `.board` jaan-boojh kar rakha (~48 B): degraded-CSS
   tests ka "asli css wapas" marker hai — Wave 54 ne isi wajah
   se poori CSS prune chhod di thi.
2. **Minifier arrow paren** (~100 B) — ek-param arrow ke paren
   gire (`(x)=>x` → `x=>x`, 50 jagah). `return (\nx)=>x` wala
   ASI kinara surakshit hai: '(' girne par param ka newline
   bhi girta hai, warna `return\nx=>x` ban jaata.
3. **Strings ROWS lang-fold** (~140 B) — export lang fixed hai,
   isliye slimmed ROWS mein sirf usi lang ki copy jaati hai
   (Wave 54 bootstrap FALLBACK fold jaisa); baaki lang
   `triTable` mein undefined rehte hain, player sirf
   `STRINGS[lang]` padhta hai. STRINGS import karne wala module
   ho to slim band rehta hai (purana pin waisa hi).

## Behaviour / hash

- Teeno lang mein HUD + restart copy byte-exact, deterministic
  export (same inputs → byte-identical file).
- Exported sim ko fixed input script par chalakar hash liya;
  source `src/sim.js` ke hash se **identical** mila
  (`test/export-shrink-wave55.test.mjs`).
- CSS probe: custom `.a`/`#aabbcc`/`:not(.landing)`/custom
  keyframes bache, editor class/element/media-ke-andar ke rule
  gire, unbalanced + nesting par prune nahi laga.
- Arrow probe: `return (\nx)=>x`, `(async)=>async`,
  `async (z)=>z`, map callback — sab exact values.

## Tests

- `node --test test/export-shrink-wave55.test.mjs
  test/export-shrink-wave54.test.mjs test/export-shrink.test.mjs`
  → **15 pass, 0 fail** (apne 6 + Wave 54 ke 5 + shrink pin ke 4).
  Wave 55 test largest ko pin se 12 KiB+ neeche lock karta hai.
- Extra regression: `test/exporter.test.js`,
  `test/export-regression.test.js`, `test/hindi-copy-guard.test.mjs`,
  `test/export-win-lose-copy.test.mjs`,
  `test/export-door-more.test.mjs` → **62 pass, 0 fail**.
- Degraded set (`export-degraded-wave52`,
  `export-degraded-notice-wave53`, `export-degraded-cache-wave54`,
  `export-runtime-fail-wave51`): sab pass, **ek apvaad** —
  `332 sfx function roop sahi` fail hai kyunki concurrent
  Task 337 ne sfx-form jaanch sakht ki hai (bina `soundForEvent`
  wala stub sfx ab degraded hota hai); ye Wave 55 ke badlaav se
  nahi hai, us test ka update Task 337/coordinator ke paas hai.

## Khula flag: shell headroom pin

Total shell headroom naap par **41,446 B** hai, 50 KiB pin se
neeche (`perf-wave5` Task 171/216 fail). Wave 55 shuru par
headroom 56.1 KiB tha; concurrent growth (exporter mein Task 337
ka ~5.8 KB, share/touch/input) ne pin pehle hi tod diya tha, aur
is task ke CSS-prune code ne ~5.7 KB aur joda (export mein
12,689 B ki bachat ke badle). Cap nahi badhaya; shell shrink
coordinator ke merge ke baad ka kaam hai — export pin ab
14,887 B headroom par hai, shell pin 8,754 B peeche hai.
