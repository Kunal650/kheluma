# Export Degraded SFX Aur Gehra — Wave 55 Task 337

> **Wave 57 sweep note:** asal `src/sfx.js` ke crash kinare
> Wave 56 Task 342 mein band hue
> (`docs/SFX-CRASH-WAVE56.md`): never-throw API, per-note
> voice saaf, voice cap, band AudioContext recovery.
> Neeche seema/test mein likha shell headroom pin fail,
> export naap aur "poora suite nahi chalaya" integration
> se pehle ki haalat hai — Wave 55/56 integration ho gaya,
> comment condense se headroom pin ke andar aaya (cap/pin
> nahi badhaya); current naap `docs/PERF-GATE.md` ke
> Wave 56 re-naap mein hai. Ajnabi return shape par notice
> na aane wali seema aur real phone/screen-reader
> UNTESTED barkaraar hai. Ye doc us samay ka record hai.

Wave 52–54 ke baad degraded SFX raaste ko aur gehrai se
jaancha: toota/khaali/galti wala sfx module, `createSfx` ke
galat roop, partial sfx, heal ke baad awaaz wapas, notice
sach, aur degraded file ka boot/play/external-0. Jaanch asal
`buildExportHtml` + nikli file fake-DOM boot/play + asal
`boot()` fake-DOM se hui
(`test/export-degraded-sfx-wave55.test.mjs`, 7 test).

**Honest state: pilot gate 0/10, users 0, revenue ₹0,
real phone UNTESTED.** Asal phone par awaaz/mute, asal
screen-reader ghoshna, aur dheema network jaancha nahi
gaya. README/BOARD/LEDGER/CHANGELOG/index.html/strings/
sw.js is task mein nahi chhue — coordinator integrate
karega. Commit/push nahi kiya. Pricing/claims nahi badle.

## Asal bug (probe se saabit, fix hue)

Sab ek hi bimari: toota/partial sfx degraded gina hi nahi
jaata tha — notice nahi, app cache zehreela (self-heal
kabhi nahi), aur nikli file aksar mari hui thi.

1. **Partial sfx object file giraata tha.** `createSfx`
   `{}` / `42` / Promise lautaaye, `isMuted`/`play`/
   `setMuted` gayab ya literal (`isMuted: false`), `null`
   return, bina return, sirf throw — export "safal" bolta
   tha, par file boot par `sfx.isMuted is not a function`
   se gir jaati thi (ya chup-chaap bina awaaz). Fix do
   parat: (a) exporter seedha literal return ki shape
   jaanchta hai — adhoora object/null/number/string/
   Promise/bina-return degraded (drop + notice + cache
   saaf); (b) bootstrap backstop — `createSfx()` ka
   natija `isMuted`/`setMuted`/`play` function wala na ho
   to awaaz band, mute chhupa, khel chalta hai.
2. **Play-time crash frame loop maarta tha.** `play`/
   `soundForEvent` throw karein, `startMusic`/
   `setMusicVolume` non-function hon, `isMuted`/`setMuted`
   throw karein — event/dhun/mute-click par exception,
   animation loop band. Fix: bootstrap mein har sfx call
   `typeof` + try/catch ke peeche (awaaz best-effort,
   khel kabhi na ruke). `soundForEvent` export ho par
   function na ho to exporter degraded ginta hai.
3. **Module-level toota sfx mari file banata tha.**
   Top-level `throw`/side-effect statement, duplicate
   decl (SyntaxError), nested/block function ko
   `export { createSfx }` (function-form jaanch ka
   jhootha pass — asal mein `createSfx is not defined`),
   `let createSfx = …; createSfx = null`, IIFE se
   `null`/`42`, self-import cycle, ajnabi dep — sab
   degraded ki jagah mari file ya chup bina-awaaz dete
   the. Fix: transformed code par top-level pure jaanch
   (sirf decl/import/export), duplicate decl jaanch,
   asal top-level decl se function-form (alias chain
   samet), reassignment/IIFE jaanch, dep sirf jaane-pehchane
   module (self/ajnabi nahi).

## Kinare jo sahi nikle / pin hue

| Kinara | Vyavhaar |
|---|---|
| Sahi roop | asal `src/sfx.js`, arrow, function-expr (bina `;` ASI samet), alias, export-list, getter, spread/identifier/call return, opts default — jhootha degraded nahi |
| Degraded file | boot + 240 frame play + restart, mute chhupa, HUD sach, network trap 0, `externalRequests` 0, bahari src/href nahi, 106 KiB pin ke andar |
| Notice sach | teeno bhasha (hi/en/hinglish) awaaz gayab bole; saaf export par notice `null`; css-only tooti ho to awaaz ka daava nahi |
| App heal | partial sfx 200: notice sirf sfx ka, file khele; server theek: sfx module + mute wapas, notice saaf, sfx refetch 2, css/sim cache se 1; heal ke baad achha sfx cache se barkarar (server phir toote bhi session mein awaaz rahe, jhootha notice nahi) |
| Khaali/HTML/JSON sfx | Wave 54 wala degraded vyavhaar barkarar (probe mein dobara saabit) |

## Seema / note (sach, chhupaya nahi)

- **Ajnabi return shape par notice nahi aayega:**
  `const bad = {}; createSfx() { return bad; }` jaisa
  identifier/call return static jaanch se bach jaata hai.
  Bootstrap file ko giraane nahi deta (mute chhupa, khel
  chale), par export notice sach nahi bolega aur cache
  saaf nahi hoga — is session mein heal nahi hoga.
  Method throw karne wala sfx bhi aisa hi hai: mute
  dikhega, awaaz best-effort chup ho sakti hai.
- Balance/pure jaanch syntax jaanch nahi hai: referenced
  decl ke andar toota code (`const x = ;` jise createSfx
  istemal kare) ab bhi mari file de sakta hai — Wave 51/52
  wali CSP seema (`new Function` parse-check nahi) waisi
  hi hai. Bina-referenced toota decl shrink gira deta hai,
  woh file chalti hai (probe pin).
- `soundForEvent` gayab ho to degraded nahi gina jaata
  (Wave 54 pin): event-awaaz chup, par play/mute/dhun
  chalta hai. Ajnabi sahi roop (top-level statement wala
  sfx, multi-declarator, indented decl, arrow params mein
  nested `)`, conditional `createSfx`) degraded gine
  jaayenge — game chalega, notice sach bolega, awaaz
  bina wajah gayab ho sakti hai. Asli `src/sfx.js` par
  asar nahi.
- **Shell headroom pin fail hai — flag, pin nahi
  badhaya:** `test/perf-wave5.test.js` total headroom
  naap ke samay 40.5 KiB < 50 KiB pin (task shuru mein
  56.1 KiB tha; parallel Wave 55 kaam ke beech ka naap
  hai, initial shell bhi +4.4 KiB badha jo is task ka
  nahi). Is task ka hissa `src/exporter.js` mein
  ~+5.8 KB raw hai (bootstrap guard + sfx jaanch,
  ek baar sankshipt karke ~2.4 KB ghataaya). Export pin
  106 KiB barkarar: sabse badi template file naap mein
  93,657 B (pin se 14,887 B neeche; parallel css shrink
  samet naap hai). Coordinator integrate par headroom
  sambhaale.
- Asal phone par degraded notice, mute/awaaz, TalkBack/
  VoiceOver ghoshna, asal server theek hone par heal —
  **UNTESTED**.

## Test

- Naye 7 test (`test/export-degraded-sfx-wave55.test.mjs`):
  partial return degraded (16 roop), toota module degraded
  (12 roop), sahi roop jhootha-degraded-nahi (13 roop),
  bootstrap backstop (ajnabi partial + throwing sfx),
  degraded file boot/play/external-0, notice teeno bhasha,
  app heal + cache sach. Fix se pehle probe mein teeno
  bug-varg saabit (boot-err/play-err/chup bina-awaaz);
  fix ke baad **7/7**.
- Degraded set (Wave 52/53/54 + naya) — **50/50**.
- Shrink set (export-shrink + wave54) aur exporter —
  shrink 9/9, `test/exporter.test.js` 15/15,
  `test/export-play-sim.test.mjs` 10/10.
- Perf set: 16/17, sirf upar wala headroom pin fail
  (parallel kaam ke beech ka naap).
- Poora suite nahi chalaya (parallel kaam ke beech count
  saaf nahi milte) — "poora suite green" ka daava nahi
  hai, coordinator integrate par chalaye.

## Chhue gaye file

- `src/exporter.js` — bootstrap sfx shape/try guard
  (`playSound` samet) + `sfxFunctionForm`/`sfxReturnOk`/
  `sfxUsable` sakht (pure top-level, duplicate,
  reassignment, IIFE, literal return shape,
  `soundForEvent` function, dep seema).
- `test/export-degraded-sfx-wave55.test.mjs` — naya,
  7 test
- `docs/EXPORT-DEGRADED-SFX-WAVE55.md` — ye doc
