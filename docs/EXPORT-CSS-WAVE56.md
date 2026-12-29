# Export CSS — Wave 56 (Task 341)

> **Wave 57 sweep note:** neeche likha shrink headroom
> lock fail aur export naap integration se pehle ki
> haalat hai — Wave 56 integration ho gaya, comment
> condense se export pin se baarah KiB se zyada neeche
> aaya aur woh lock phir pass hai (pin nahi badhaya);
> current naap `docs/PERF-GATE.md` ke Wave 56 re-naap
> mein hai. Fail-safe bache hue kinare aur real phone
> UNTESTED barkaraar hai. Ye doc us samay ka record hai.

Wave 55 ke CSS editor-selector prune ko kinare ke cases se
gehrai mein jaancha. Sirf `src/exporter.js` ke CSS-prune/
minify hisse, naya test aur ye doc chhua; board/ledger/
README/CHANGELOG/sw coordinator ke paas rahe. Real phone
**UNTESTED** — naap Node export se hai, asal phone par nahi.
Users 0, revenue ₹0, pilot gate 0/10 — koi fake claim nahi.

## Asal bug mile aur fix hue (sab `src/exporter.js` mein)

1. **Functional pseudo wala editor rule bacha tha** —
   `.toolbar:not(.x)`, `.landing:is(.x)`,
   `select:not([hidden])`, `.palette:has(> button)`,
   `.toolbar:nth-child(2)` export mein reh jaate the,
   kyunki `(` dekhte hi poora selector fail-safe rakha
   jaata tha. Ab `[...]`/`(...)` ke andar ka naam shart
   nahi maana jaata; bahar ka dead naam/element hi rule
   giraata hai. Player wale `.x:not(.landing)`,
   `:not(.toolbar)`, `:is(.toolbar, .touch-btn)`,
   `main:has(.toolbar)`, `button:not(.on)` bache.
   `[class~="toolbar"]`/`[id="share-link"]` bhi ab
   editor class/id maangne par girte hain; `i` flag
   wala aur anjaan attribute selector bacha.
2. **Comment compound ko descendant bana raha tha** —
   comment whitespace nahi hai, par prune/minify use
   space bana dete the: `.signboard-card/**/.help`
   → `.signboard-card .help`, `button/**/:hover`
   → `button :hover`. Ab space sirf wahan padta hai
   jahan token jud jaayein (`1px/**/solid`,
   `@media/**/screen`, `0/**/0`, `screen and (...)`).
   Ye minifier mein bhi fix hai, taaki `url(...)` wali
   CSS par prune band hone par bhi compound na toote.
3. **@layer order dedup se flip ho sakta tha** —
   ek jaisi rule ki pehli copy giraane wala dedup
   `@layer b, a;` statement aur duplicate `@layer`
   block bhi gira deta tha, jisse layer precedence
   ulta ho sakta tha. Ab semicolon statement aur
   `@layer` wali rule dedup se bahar hain; aam
   duplicate rule ab bhi ek hi rehti hai.
4. **@keyframes naam takraav** — `@keyframes toolbar`
   jaisa editor-naam wala keyframes player ke
   `.a { animation: toolbar 1s; }` ke saath kat
   jaata tha. Ab do pass hain: pehle editor rule
   girte hain, phir bache hue rule jo animation naam
   use karein woh keyframes rakha jaata hai (quoted
   naam aur `@media` ke andar wala bhi). Sirf editor
   use kare to gira (`skeleton-shimmer` ab bhi gaya),
   `var(--anim)` naam par fail-safe sab rakha.
5. **Escape-aware scan** — `[data-x=a\].toolbar].a`
   aur `.\{` jaise selector par bracket/brace ginati
   escape ko nahi samajhti thi, jisse prune ruk jaata
   ya galat kat sakta tha. Ab prelude, block, selector
   list, attribute/paren strip aur comment strip —
   sab escape chhod kar aage badhte hain. Escaped
   dead naam (`.tool\62 ar`, `#share\-link`) ab bhi
   fail-safe bacha hai.
6. `@starting-style` ke andar bhi prune lagta hai
   (pehle poora block verbatim rehta tha).

## Jaanche gaye kinare (test mein band)

Nested `@media`/`@supports`/`@layer`/`@container`/
`@scope`/`@starting-style`, print (`@page` + `#touch`
chhupana bacha, editor print rule gira), dark mode
(`prefers-color-scheme: dark` mein player bacha),
reduced-motion, `:not`/`:is`/`:has`/`:where`,
pseudo-element (`::before`/`::after`/`::marker`),
attribute selector, CSS variable + `@property` +
`var()` fallback + `calc()` space, `@keyframes`
takraav, comment/string ke andar braces
(`content: "/* } .toolbar { */"`), editor-only banam
player-shared selector list, case (`.TOOLBAR` bacha,
`SELECT` gira), escaped selector, nesting aur
unbalanced CSS par fail-safe.

Fail-safe bache hue (jaan-boojh kar, size ke badle
suraksha): `:is(.toolbar, .palette)` aur
`main:has(.toolbar)` jaise sirf-andar-dead selector,
escaped dead naam, CSS nesting ke andar ke rule,
`url(...)` wali CSS par prune band, anjaan custom
keyframes. Inse player CSS kabhi nahi katta.

## Naap

Task shuru par (hi export): demo **91,570 B**, largest
template (pahadi-rasta) **93,657 B**, `<style>` hissa
**2,523 B**. Fix ke baad asal `styles.css` par style
hissa **byte-identical 2,523 B** hai — asal CSS mein
comment/functional-pseudo/@layer/escape hai hi nahi,
isliye mera badlaav export size nahi badhaata.

Kaam ke dauraan concurrent workers ne runtime module
(share/app/sfx/qr/touch) badhaaye, isliye antim naap
par demo **95,277 B** / largest **97,364 B** mila.
Pin **106 KiB (108,544 B)** waisa hi hai, largest pin
se **11,180 B** neeche hai, external requests har
case mein **0**, koi URL nahi, export deterministic.

## Tests

- `node --test test/export-css-wave56.test.mjs` →
  **10 pass, 0 fail** (naye).
- Shrink set (`export-css-wave56` +
  `export-shrink-wave55` + `export-shrink-wave54` +
  `export-shrink`): **24 pass, 1 fail**. Ek fail
  Wave 55 ka "largest pin se 12 KiB+ neeche" headroom
  lock hai (largest 97,364 B > 96,256 B) — ye upar
  wali concurrent runtime growth se hai, CSS se nahi
  (style hissa byte-identical hai). Pin nahi badhaya;
  headroom wapas laana coordinator/merge ka kaam hai.
  Wave 54/55 ke exported-sim hash test dono pass —
  behaviour/hash pin barkarar.
- Sambandhit regression (`exporter`,
  `export-regression`, degraded set Wave 51–55,
  print cascade/layer/cross-nested): **114 pass,
  0 fail**.
