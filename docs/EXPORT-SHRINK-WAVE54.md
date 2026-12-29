# Export Shrink — Wave 54 (Task 331)

> **Wave 55 sweep note:** Wave 54 integration ho gaya hai
> — neeche ka naap `docs/PERF-GATE.md` ke Wave 54 re-naap
> se mel khata hai aur current board `docs/BOARD.md` par
> hai. Headroom wala dhyaan ab bhi barkarar hai: agli
> growth headroom assert par consciously fail karegi, pin
> chupke se nahi badhna chahiye. Ye doc us samay ka record
> hai. Real phone ab bhi UNTESTED hai.

Pin **106 KiB (108,544 B) bilkul nahi badhaya**, cap bhi waisa hi.
Sirf `src/exporter.js` chhua; board/ledger/README/CHANGELOG/index/
strings/sw coordinator ke paas rahe.

## Naap (hi export, asal styles.css + sfx ke saath)

| Case | Pehle | Baad mein |
| --- | ---: | ---: |
| demo | 105,692 B | **103,060 B** |
| largest template (pahadi-rasta) | 107,779 B | **105,147 B** |
| pin se headroom (largest) | 765 B | **3,397 B** |

Note: task shuru par demo 105,182 B / largest 107,269 B naapa tha;
kaam ke dauraan concurrent waves ki growth se demo 105,692 B /
largest 107,779 B ho gaya tha. Shrink dono haalaton mein
**2,632 B** hai. External requests har case mein **0**, koi URL nahi.
En demo 102,175 B, hinglish demo 102,509 B (baad mein).

## Kya shrink kiya (sab `src/exporter.js` mein)

1. **Bootstrap lang-fold** — export lang pehle se fixed hai, isliye
   bootstrap ke `FALLBACK` aur localize `swaps` tables mein sirf
   usi lang ki entry jaati hai; baaki do bhashaon ki copy player
   kabhi padhta hi nahi. Token-span kataai hai, shape na mile to
   original code wapas (fail-safe). Bundle cache ab lang ke saath
   key hota hai. Bootstrap source ka `var FALLBACK = {...}` literal
   waisa hi raha (hindi-copy-guard use parse karta hai).
2. **Minifier bool/number/comma** — `true/false` → `!0/!1`, lekin
   key/property/method naam (`{true:1}`, `a.true`,
   `class{true(){}}`, `x as true`) kabhi nahi kate. Plain decimal
   literal ki sabse chhoti exact spelling (`0.50` → `.5`,
   `1000` → `1e3`, `0.0001` → `1e-4`); candidate tabhi jeet-ta hai
   jab wapas parse karke identical double mile, aur `1.` ke baad
   member access wala case (`1.0.toString()`) surakshit raha.
   Trailing comma (`{a:1,}`, `[1,2,]`, `f(a,)`) gira, lekin
   elision `[1,,]` (length 2) exact raha.
3. **CSS value shrink** — declaration value context mein
   `#ffffff` → `#fff`, `#aabbcc` → `#abc`, `0.50` → `.5`.
   Selector context kabhi nahi kata (`#aabbcc {…}` id selector
   exact rehta hai), string/url content bhi nahi.
4. **Dohra `"use strict"` gira** — outer script ka strict har
   module IIFE par laagu hai; har module mein dohrana dead bytes
   tha. Module wrapper ka `return{…};` semicolon bhi gira.

CSS poori prune (editor selectors giraana) jaan-boojh kar **nahi**
kiya: purane tests `.board{` ko "asli css wapas" marker aur custom
`.a` css ko verbatim pin karte hain; woh todna is task ke dayre
se bahar tha.

## Behaviour / hash

- Teeno lang mein HUD + restart copy byte-exact, deterministic
  export (same inputs → byte-identical file).
- Exported sim ko fixed input script par chalakar hash liya;
  source `src/sim.js` ke hash se **identical** mila
  (`test/export-shrink-wave54.test.mjs`).
- Minifier probe: bool keys/method, numbers, elision, trailing
  comma, `case true`, ternary — sab exact values.

## Tests

- `node --test test/export-shrink-wave54.test.mjs test/export-shrink.test.mjs`
  → **9 pass, 0 fail** (apne 5 + shrink pin ke 4).
- Extra regression: `test/exporter.test.js`,
  `test/hindi-copy-guard.test.mjs`, `test/export-win-lose-copy.test.mjs`,
  `test/export-door-more.test.mjs` → **56 pass, 0 fail**.

Koi naya bug nahi mila. Ek dhyaan: concurrent waves export ko
lagatar badha rahe hain (task ke dauraan +510 B); headroom ab
3,397 B hai, agli growth `export-shrink-wave54` ke 2 KiB
headroom assert par consciously fail karegi.
