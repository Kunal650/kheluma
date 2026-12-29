# Export CSS @layer — Wave 57 (Task 346)

> **Wave 59 sweep note:** neeche ka naap (94,565/96,652 B) aur
> "poora suite coordinator ke paas" integration se pehle ke
> hain. Wave 58 Task 351 mein uppercase `@IMPORT` external-scan
> kinara bhi band hua (`docs/EXPORT-CSS-UPPERCASE-WAVE58.md`);
> current naap `docs/PERF-GATE.md` par hai. Purana record
> historical hai, real phone UNTESTED barkaraar.

Wave 56 ke `@layer` dedup precedence fix ke aage
`@layer` ke aur kinare jaanche: nested `@layer`,
anonymous layer, order statement banam block,
`!important` layer reversal, `@layer` ke andar
`@media`/`@supports`, aur editor-only rule layer ke
andar prune hone par bache hue rule ka kram/precedence.
Sirf `src/exporter.js` ke CSS-prune hisse, naya test
aur ye doc chhua; board/README/LEDGER/CHANGELOG/
index/strings/sw.js coordinator ke paas rahe. Real
phone **UNTESTED** — naap Node export se hai, asal
phone par nahi. Users 0, revenue ₹0, pilot gate 0/10 —
koi fake claim nahi.

## Asal bug mile aur fix hue (sab `src/exporter.js` mein)

1. **Editor-only named layer girne se precedence flip**
   — `@layer a { .toolbar {...} }` prune ke baad poora
   block gir jaata tha. Layer ka order pehli baar aane
   se sthaapit hota hai, isliye
   `@layer a{editor} @layer b{.x blue} @layer a{.x red}`
   mein blue jeetna chahiye tha, par khaali `a` girne
   se `a` ka order `b` ke baad khisak gaya aur red
   jeet jaata. Ab khaali named layer `@layer a{}`
   bankar apni jagah rehta hai. Ye nested
   (`@layer a { @layer b {editor} }`), dotted naam
   (`a.b`), naam ke case (`A` aur `a` alag layer),
   sirf dead `@keyframes` wala, named ke andar
   anonymous editor layer, aur
   `@media`/`@supports`/`@container`/`@scope`/
   `@starting-style` ke andar sthaapit layer — sab par
   lagta hai, wrapper condition samet wahin rehta hai
   (flatten nahi hota). Anonymous layer naam se dobara
   nahi milta, isliye khaali anonymous girna surakshit
   hai aur waisa hi raha.
2. **Uppercase at-rule prune/dedup se bahar the** —
   at-rule naam case-insensitive hain, par prune sirf
   chhote akshar pehchaanta tha. `@LAYER a` ke andar
   editor rule bacha rehta tha, aur duplicate `@LAYER`
   block dedup se gir kar (Wave 56 wala hi) order flip
   kar sakta tha; `@MEDIA` ke andar ka layer bhi
   verbatim rehta tha. Ab
   media/supports/layer/container/scope/
   starting-style/keyframes ki pehchaan aur dedup ki
   `@layer` jaanch case-insensitive hai.

## Jaanche gaye kinare (test mein band)

Nested `@layer` (khaali nested bhi order rakhe),
nested order statement (`@layer a { @layer c, b; ... }`),
statement block ke aakhir mein (`;}` minify hokar `}`
— CSS Syntax mein nested `}` at-rule statement khatm
kar deta hai, isliye ye bug nahi, kram test mein band
hai), anonymous layer (khaali gire; duplicate anonymous
dono rahein kyunki har anonymous alag layer hai aur
dusra baad mein sthaapit hota hai), order statement
banam block (statement pehle, statement baad mein —
baad wala order nahi badalta, jagah samet rehta hai;
`@media` ke andar statement wrapper samet), `!important`
reversal (pehle layer ka important jeetta hai,
unlayered important sabse peeche — transform kram aur
flag barkarar rakhta hai; `! important` space aur
`!IMPORTANT` case bhi; ek layer mein duplicate
important ki aakhri copy), `@layer` ke andar
`@media`/`@supports` mein editor prune, editor rule
beech se girne par bache rule ka aapas ka kram,
shared selector list (`.toolbar, .x`) layer ke andar,
layer ka naam editor shabd (`@layer toolbar`) hone par
player rule na girna, print layer ke andar `#touch`
chhupana bacha rehna.

## Naap

Fix se pehle aur baad mein asal `styles.css` par naap
byte-identical hai (asal CSS mein `@layer` hai hi
nahi): demo **94,565 B**, largest template
(pahadi-rasta) **96,652 B**, `<style>` hissa
**2,523 B**. Pin **106 KiB (108,544 B)** waisa hi hai,
largest pin se **11,892 B** neeche hai, external
requests har case mein **0**, koi URL nahi, export
deterministic. Khaali named layer bachane se sirf
usi CSS mein kuch byte badhte hain jisme editor-only
named layer ho — asal CSS mein aisa kuch nahi.

## Tests

- `node --test test/export-css-layer-wave57.test.mjs`
  → **9 pass, 0 fail** (naye).
- Task nirdesh ke mutaabiq sirf apni test file chalaai;
  poora suite aur board/ledger update coordinator ke
  paas hai.
