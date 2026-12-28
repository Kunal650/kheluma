# Print Cascade Kinare — Wave 38 Task 253

Wave 37 ka print guard (`docs/PRINT-GUARD-CSS-WAVE37.md`)
cascade winner (`!important`, phir order) naapta tha, par
ye maan leta tha ki jeetne wali declaration har print
mahaul mein lagegi. Is task mein cascade ke kinare
jaanche gaye: specificity jeet, `!important`, baad wala
rule, `@media print` banam screen leak, CSS variables
print mein, nested `@media`, `@import`, inline style, aur
dark-mode media ka print par asar.

**Sach board: users 0 · revenue ₹0 · cost ₹0 · pilot gate
0/10. Asal print abhi UNTESTED hai** — ye CSS-level sim
hai, kagaz par kuch chhapa nahi hai. Guard PASS hone se
print PASS nahi hota; toner, kagaz, printer-PC ki Hindi
font, background-graphics setting aur ek-page fit asal
print par hi sach honge. Is fix se koi kamai ka daava
nahi hai.

## Chhed jo mile (purana guard sab par PASS deta tha)

Har chhed pehle synthetic case chala kar saabit kiya gaya
(purana guard PASS, jabki kagaz par safed/halka rang
chhapta), phir band kiya gaya. Naya model: har rule ke
saath **certainty** hai — pakka (har print mahaul mein
lagega) ya shart wala — aur buri declaration tabhi bachti
hai jab pakki achhi declaration use cascade
(`!important`, phir layer, phir order) mein haraye.

1. **Shart wala print override.** `@media print and
   (prefers-color-scheme: dark)` ya `(max-width: 700px)`
   ke andar ka kaala override purane guard ko jeet-ta
   dikhta tha; light-mode print ya chaudi A4 par woh lagta
   hi nahi aur screen ka safed chhapta. Waisa hi
   `@supports`/`@container`/`@scope`/unknown at-rule
   (`@starting-style`, `@-moz-document`) ke andar ka
   override, shart wala `display: none` chhupana, shart
   wala `opacity: 1`, shart wali `color-scheme: light`
   pin, aur shart wala `print-color-adjust: exact` —
   sab ab shield nahi hain. Pakki shartein (portrait A4,
   `max-width: 2000px`, `not screen`) ab bhi shield hain.
2. **`@layer` precedence.** Layered print override ko
   bina-layer screen rule harata hai; layer kram order se
   upar hai (baad wale layer ka safed pehle layer ke print
   kaale ko harata hai); `!important` mein layer kram ulta
   ho jaata hai (layered `!important` bina-layer ko, pehla
   layer baad wale ko harata hai). Purana guard layer ko
   pardarshi maan kar sirf order dekhta tha. Shart ke
   andar ghoshit layer ka kram anishchit maana jaata hai —
   us par shield nahi banta.
3. **CSS variable sambhav value.** Dark-only achhi
   paribhasha (`@media (prefers-color-scheme: dark)` mein
   `--ink: #000`, base mein `--ink: #fff`) order mein
   baad mein hone se purane guard ko kaali dikhti thi;
   light print mein safed chhapta. Kisi aur selector
   (ancestor ho sakta hai) wali buri paribhasha bhi
   adrishya thi jab `:root` par achhi paribhasha ho.
   Shart wali paribhasha ke saath fallback bhi sambhav
   value hai. Ab var ki har sambhav value naapi jaati hai;
   paribhasha tabhi hat-ti hai jab usi selector par pakki
   paribhasha use cascade mein haraye. Inline style ka var
   bhi aise hi naapa jaata hai.
4. **Na-lagne wali stylesheet.** HTML comment, script
   string, `<template>`, `<noscript>` ke andar ki
   `<style>`, `alternate`/`disabled` link, galat `type`,
   dark-media link, aur `@import ... layer` /
   `supports(...)` / dark-print media — ye sab achha
   override bankar buri declaration ko dhak dete the,
   jabki browser unhe lagata hi nahi (ya shart par lagata
   hai). Ab ye shield nahi bante; `@import` ka layer aur
   supports asal cascade mein gina jaata hai.
5. **Adrishya rang property.** Logical border
   (`border-inline-color`/`border-block-color`), SVG
   `stop-color`/`flood-color`/`lighting-color`,
   `text-emphasis`, `@keyframes` ka rang (animation fill
   print par dikh sakta hai), `@page` background aur
   margin-box (`@top-center`) ka rang — koi jaancha nahi
   jaata tha. Ab sab fail-closed jaanche jaate hain.
6. **`:focus` chhoot.** Purana guard `:hover`/`:focus`
   dono chhod deta tha. Hover print mein nahi dikhta, par
   focused element ka outline/rang chhap sakta hai — ab
   `:focus`/`:focus-visible` jaancha jaata hai
   (`::selection` jaise print-adrishya pseudo ab bhi
   chhode jaate hain).
7. **Specificity** alag selector par pehle se fail-closed
   tha — zyada specific screen safed ko kam specific print
   kaala nahi dhakta tha, kyunki buri declaration apne
   aap ullanghan hai. Ye vyavhaar test mein pin kiya gaya;
   ek hi selector par specificity barabar hoti hai, isliye
   `!important`/layer/order hi faisla karte hain.

## Asal page par mila leak (fix kiya)

- **`body.cb-safe :focus-visible` ka narangi outline**
  (`styles.css`, index/verify) 3.87:1 tha aur print mein
  halka chhapta; pehle `:focus` chhoot se chhupa tha.
  Print block mein `outline-color: #555` joda — sirf
  print CSS badla, screen roop waisa ka waisa hai.

Iske alawa kisi page ka screen/print rang nahi badla.
Guard ka core `test/print-contrast-guard.test.mjs` se
`test/print-guard-core.mjs` module mein nikala gaya taaki
naya cascade test wahi guard jaanch sake; vyavhaar wahi
hai, upar wale chhed band hue hain.

## Mutation proof

- `test/print-cascade-wave38.test.mjs` ke synthetic case
  har chhed ko dobara daal kar fail hona saabit karte
  hain, aur achhe case (pakka override, layer
  `!important` ulta kram, pakki var paribhasha) pass
  rehte hain. Ek mutation test saaf synthetic page mein
  chaar tarah ke leak daal kar guard fail, restore par
  pass saabit karta hai.
- Asal page par bhi asthaayi leak daal kar jaancha gaya
  (report mein): leak daalo → guard fail → restore →
  pass.

## Test count

- `node --test test/print-cascade-wave38.test.mjs`:
  **9 tests, 9 pass**.
- `node --test test/print-contrast-guard.test.mjs`:
  **57 tests, 57 pass** (Wave 37 jitne hi; hidden
  allowlist jaanch ab pakka-chhupa model se hoti hai aur
  sach-board jaanch mein ye doc bhi shaamil hai).
- Board/ledger/README numbers nahi badle, kuch push nahi
  hua, koi commit nahi — sirf guard core/test, ye doc,
  aur upar wala ek print-CSS fix chhua.

## Sim ki seema (honest)

- Selector exact milaan par hai: zyada specific print
  override kam specific screen rang ko dhakta ho to bhi
  guard fail karega — jaan-boojh kar sakht, jhootha pass
  nahi deta. DOM tree nahi padha jaata, isliye ancestor
  scope wala var sambhav maana jaata hai (false fail ho
  sakta hai, false pass nahi).
- `@supports (display: grid)` jaisi asal mein sach shart
  bhi pakki nahi maani jaati — achha override wahan rakha
  ho to guard fail karega. Override bina shart rakho.
- `@keyframes` ka bura rang fail hai chahe animation
  istemal ho ya na ho; kaun sa selector animate hota hai
  guard nahi jaanta.
- Media feature A4 portrait maan kar classify hote hain
  (chaudaai ~700–794px). Landscape ya doosra kagaz chune
  to kuch `max-width` rule alag lag sakte hain.
- Emoji, canvas bitmap, JS se bane inline style aur JS
  template ke andar ke rang guard ke bahar hain.
- Asal print UNTESTED hai: pehla asal print pilot se
  pehle kisi asal printer par karke dekhna hai (B&W,
  background graphics band karke bhi ek copy). Users 0,
  revenue ₹0.
