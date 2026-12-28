# Editor Touch Dobara Jaanch — Wave 28 Task 203

> ## ⚠️ REAL PHONE UNTESTED
> **Ye audit code-read + fake-DOM sim hai, asal ungli test NAHI.**
> Kisi asal phone par editor touch abhi tak test nahi hua — na paint
> drag, na pinch, na sticky bar. Neeche ke "pass" sirf Node mein
> fake DOM par asal `src/app.js` pointer handler chalane se mile hain.
> Pilot phone-check (`docs/PHONE-CHECK-HINDI.md`, verify harness ka
> `pilot-touch-48`) abhi bhi UNTESTED hai. Users 0, revenue ₹0 —
> is audit se koi number nahi badla.

## Kya jaancha

- `src/app.js` canvas pointer wiring: paint/erase/fill/entity tap,
  paint drag, ek-ungli pan mode, do-ungli pinch zoom+pan
  (`src/zoom.js`, `src/pan-mode.js` maths pehle se unit-tested).
- Multi-touch: 2 ungli pinch, 3 ungli, pinch se ek ungli uthna,
  `pointercancel`, canvas ke bahar release, window blur.
- `src/touch.js` play buttons (pointerdown/up/cancel/leave, multi-hold).
- `styles.css` tap targets, `touch-action`, sticky controls
  (play mein `#touch` sticky-bottom; editor toolbar sticky nahi).
- Scroll vs paint takraav: canvas `touch-action: none`.

Tareeka: pehle fake-DOM probe se har shaq confirm kiya (asal `boot()`
chalakar tile map padha), phir chhota fix, phir wahi probe test ban
gaya — `test/touch-audit-wave28.test.mjs` (10 test).

## Kya mila, kya fix hua

| # | Bug (probe se confirm) | Fix |
|---|---|---|
| A | **Teesri ungli paint kar deti thi.** `pointers.size === 2` par hi pinch banta tha; size 3 paint wale raaste par gir jaata tha. | Size ≥ 2 par paint/pan band; size 2 = pinch, size 3+ par pinch roka, 3→2 par nayi pinch wahi se shuru (jhatka nahi). |
| B | **Tez paint-drag mein gap.** Sirf event wala tile rangta tha; probe row `10000001`. | Naya pure `tileLine()` (Bresenham, `src/editor.js`); drag pichhle tile se naye tak poori line rangta hai. |
| C | **Bahar release par atka pointer.** View `pointerup` sirf `painting=false` karta tha, pointer map saaf nahi hota tha; agli tap galat pinch ban kar kha jaati thi (paint nahi hota tha). Mouse drag mein capture bhi nahi tha. | `canvas.setPointerCapture()` (best-effort) + view `pointerup`/`pointercancel` bhi wahi `endPointer` saaf-safai + window `blur` par poora reset. Canvas ke bahar ki ajnabee tap ko `endPointer` haath nahi lagata. |
| D | **Erase-drag entity nahi hatata tha** (tap hatata tha, drag sirf tile). | Erase-drag bhi tap wala `eraseAt` raasta: entity hate, start/aakhri goal protected rahe. |
| E | **Boot crash (touch se bahar, par editor hi nahi khulta).** Teen jagah `const el = el(id)` TDZ — `applyLang`/`syncZoomLabels` chalte hi `ReferenceError`. Koi test `boot()` nahi chalata tha, isliye pakda nahi gaya. | Inner variable ka naam `node`; ab fake-DOM boot test isey pin karta hai. |
| F | **48px se chhote tap target:** verify checkbox label ~24px uncha, inline link (guide/footer) ~21px. | `#verify-list label` min-height/min-width 48px (glyph 24px raha, feedback radio jaisa pattern); `p a, footer a` ko `padding-block: 14px` (~48px+ hit area). |

Pehle se sahi mila (badla nahi): button/select/summary/range/touch-btn
sab ≥48px (touch-btn 64px), play touch bar sticky-bottom + safe-area
padding, touch buttons par pointercancel/leave release aur multi-hold
(`test/touch.test.js`), pinch maths clamp 1–3x (`test/wave6-zoom.test.js`),
pan-mode decision (`test/wave7-pan-mode.test.js`), canvas
`touch-action: none` isliye paint drag page ko scroll nahi karta.

## Kya bacha (flag, fix nahi — bada redesign chahiye ya asal phone)

1. **Tile khud chhota tap target hai.** 360px phone par 32-tile level
   1x par ~11px/tile, 3x zoom par bhi ~34px — 48px floor se neeche.
   Zoom hi ilaaj hai abhi; bada zoom ya tile-snap bada redesign hai.
2. **Editor toolbar/palette sticky nahi hai.** Canvas tak scroll
   karne par tool button upar chhoot jaate hain. Toolbar kai-row
   uncha hai, sticky karne se canvas ki jagah kha jaayega — pehle
   asal phone par dekhna hoga ki dard asal hai ya nahi.
3. **Canvas se page scroll shuru nahi hota** (`touch-action: none`
   paint ke liye zaroori). Canvas ke bahar se scroll hota hai;
   chhoti screen par ye uljhan asal phone par hi pata chalegi.
4. **Pinch se ek ungli uthne par bachi ungli dead rehti hai** jab tak
   uthakar dobara na rakho. Ye jaan-bujhkar hai (warna bachi ungli
   jhatke se paint kar deti), par asal ungli par kaisa lagta hai —
   UNTESTED.
5. **Palm rejection nahi hai** — hatheli canvas chhue to teesri ungli
   wala raasta (paint band) hi bachaav hai. Asal phone par jaanch baaki.
6. **iOS Safari** pointer events / pinch gesture ka vyavhaar sim mein
   nahi aata. UNTESTED.

## Tests

- Naye: `test/touch-audit-wave28.test.mjs` — 10 test (tileLine unit,
  fake-DOM boot + A/B/C/D/E vyavhaar, F CSS pin). Sab pass.
- Poora suite `node --test` chala kar verify kiya: 1507 pass, 0 fail
  (is task ke samay). Shell size thoda badha (tileLine + pointer
  saaf-safai + CSS 2 rule); cap nahi badhaya — initial 635.9/700 KiB,
  total 883.1/920 KiB, perf gate pass raha.
