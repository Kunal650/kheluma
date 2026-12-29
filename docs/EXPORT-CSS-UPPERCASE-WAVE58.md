# Export CSS Uppercase — Wave 58 (Task 351)

> **Wave 59 sweep note:** neeche ka "poora suite aur board
> coordinator ke paas" integration se pehle ka hai — Wave 58
> integration ho gaya, current board `docs/BOARD.md` aur
> current naap `docs/PERF-GATE.md` par hai. Purana record
> historical hai, real phone UNTESTED barkaraar.

Wave 57 ke `@layer` kaam ke aage exporter CSS prune
mein uppercase/mixed-case kinare jaanche: at-rules
(`@LAYER`/`@MEDIA`/`@KEYFRAMES`/`@SUPPORTS` aur
baaki), properties, pseudo-classes (`:NOT`/`:HAS`),
aur selectors (`CLASS`/`ID` attr, element/class case).
Sirf `src/exporter.js` ka ek hissa, naya test aur ye
doc chhua; board/README/LEDGER/CHANGELOG/index/
strings/sw.js coordinator ke paas rahe. Real phone
**UNTESTED** — naap Node export se hai, asal phone par
nahi. Users 0, revenue ₹0, pilot gate 0/10 — koi fake
claim nahi.

## Asal bug mila aur fix hua (`src/exporter.js`)

**Uppercase `@IMPORT` external scan se nikal jaata
tha** — `EXTERNAL_PATTERNS` mein `@import` wali
pattern par `/i` flag nahi tha, jabki CSS at-rule
naam case-insensitive hain. `@IMPORT "x.css"` aur
`@ImPoRt url(x.css)` export ke `<style>` mein ghus
jaate the aur `externalRequests` 0 dikhta tha, jabki
lowercase `@import` par `EXPORT_EXTERNAL_REF` error
aata tha — matlab export apne "koi external load
nahi" daave par jhooth bol sakta tha. Ab pattern
`/@import\b/i` hai, har case fail-closed. Baaki CSS
patterns (`url(`, `image-set(`, `src`/`href`,
`action`, meta refresh) pehle se `/i` the; JS wale
(`fetch`, `eval`, …) case-sensitive hi sahi hain
kyunki JS naam case-sensitive hain.

## Jaanche gaye kinare (test mein band, sab sahi nikle)

- **At-rules**: `@SUPPORTS (DISPLAY: GRID)`,
  `@CONTAINER`, `@SCOPE`, `@STARTING-STYLE`,
  `@MEDIA PRINT` ke andar editor rule gire, player
  bache (`#touch` chhupana `!IMPORTANT` samet);
  `@LAYER B, A;` statement jagah samet; `@FONT-FACE`/
  `@PAGE` verbatim.
- **`@KEYFRAMES`**: dead uppercase aur
  `@-WEBKIT-KEYFRAMES` girein; `ANIMATION`,
  `ANIMATION-NAME`, `-WEBKIT-ANIMATION`, mixed-case
  property se reference ho to bachein, `FROM`/`TO`
  waisi hi; `ANIMATION: VAR(--a)` par dead keyframes
  bhi safe side bache. Keyframes naam case-sensitive
  hai — `animation: TOOLBAR` lowercase `toolbar` ko
  reference nahi karta, isliye uska girna sahi hai.
- **Pseudo-classes**: `.x:NOT(.toolbar)`,
  `.y:Has(> .toolbar)`, nested `:not(:IS(.toolbar))`
  player rule bachein; `.toolbar:NOT(.x)` aur
  `.palette:HAS(.x)` girein. `:IS`/`:WHERE` ke andar
  sirf editor ho to rule bacha rehta hai (safe side,
  sirf byte — galat prune nahi). `:HOVER`, `::BEFORE`,
  `:ROOT` uppercase bachein.
- **`CLASS`/`ID` attr**: attr naam case-insensitive
  hai, isliye `[CLASS~=toolbar]`/`[Id="palette"]`
  girein; value case-sensitive hai, isliye
  `[class~=TOOLBAR]` bache; `i`/`I` flag par bache
  (safe), `s`/`S` flag par gire.
- **Element/class case**: `INPUT`/`Svg`/`A` editor ke
  girein; `.TOOLBAR`/`#TOOLBAR`/`DIV.x` player ke
  bachein.
- **Properties/minifier/dedup**: `CALC(100% - 10PX)`
  aur `SCREEN AND (` ke zaroori space bachein,
  `#AABBCC` → `#ABC`, `#AaBbCc` waisa hi, `0.50PX` →
  `.5PX`, `--MyVar`/`VAR(--MyVar)` case barkarar;
  duplicate `@MEDIA SCREEN` block ki aakhri copy
  rahe, property case alag (`color` banam `COLOR`) ho
  to dono kram samet rahein; string ke andar
  `</STYLE>` uppercase bhi escape ho.

## Naap

Fix se pehle aur baad mein asal `styles.css` par naap
byte-identical hai (asal CSS mein uppercase CSS ya
`@import` hai hi nahi): demo **93,573 B**, largest
template (pahadi-rasta) **95,660 B**, `<style>` hissa
**2,523 B** (test mein exact byte-check band hai).
Pin **106 KiB (108,544 B)** waisa hi hai, largest pin
se **12,884 B** neeche hai, external requests har
case mein **0**, koi URL nahi, export deterministic.

## Tests

- `node --test test/export-css-uppercase-wave58.test.mjs`
  → **7 pass, 0 fail** (naye).
- Task nirdesh ke mutaabiq sirf apni test file chalaai;
  poora suite aur board/ledger update coordinator ke
  paas hai.
