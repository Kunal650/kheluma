# Print Layer Kinare — Wave 39 Task 258

> **Wave 41 sweep note:** neeche wala print guard naam ke escape
> decode karta tha, par value/selector ke escape nahi — poori-escaped
> safed value chupchaap nikal jaati thi. Ye Wave 40 Task 263 mein
> band ho gaya hai (`docs/PRINT-ESCAPED-WAVE40.md`). Ye doc us samay
> ka record hai; asal print ab bhi UNTESTED hai.

Wave 37 ka print guard (`docs/PRINT-GUARD-CSS-WAVE37.md`)
aur Wave 38 ka cascade model
(`docs/PRINT-CASCADE-WAVE38.md`) layer precedence naapta
tha — bina-layer normal har layered normal ko harata hai,
baad wala layer pehle ko, `!important` mein kram ulta.
Is task mein `@layer` ke aur kinare synthetic case se
jaanche gaye: ghoshna banam istemal kram, bina-layer
banam layered, `!important` ulta kram, nested layer,
layer ke andar `@media print`, anonymous layer, aur
`@import layer()`.

**Sach board: users 0 · revenue ₹0 · cost ₹0 · pilot gate
0/10. Asal print abhi UNTESTED hai** — ye CSS-level sim
hai, kagaz par kuch chhapa nahi hai. Guard PASS hone se
print PASS nahi hota; toner, kagaz, printer-PC ki Hindi
font, background-graphics setting aur ek-page fit asal
print par hi sach honge. Is fix se koi kamai ka daava
nahi hai.

## Chhed jo mile (purana guard sab par PASS deta tha)

Har chhed pehle synthetic case chala kar saabit kiya gaya
(purana guard PASS, jabki kagaz par safed rang chhapta),
phir `test/print-guard-core.mjs` mein band kiya gaya:

1. **Escaped naam.** `@layer \61, b;` ghoshna ke baad
   `@layer a` print override purane guard ko naya
   baad-wala layer dikhta tha aur shield ban jaata tha,
   jabki `\61` asal mein `a` hi hai aur `b` ka safed
   jeet-ta hai. Waisa hi `@lay\65r a, b;` (escaped
   at-rule naam) aur `a\-b` banam `a-b`. Ab ident token
   escape decode karke milaya jaata hai — layer naam,
   at-rule naam, property naam (`col\6fr`) aur media type
   (`@media pr\69nt`) sab.
2. **Galat layer naam.** `@layer a . b {}` (dot ke
   aas-paas whitespace), `@layer a b {}`, `@layer a, b
   {}` (comma-soochi block mein), `@layer .a {}`,
   `@layer 123 {}` — browser poora block phenk deta hai,
   purana guard pehla shabd utha kar parent/phantom layer
   bana leta tha aur andar ka kaala shield ban jaata tha.
   Galat ghoshna (`@layer b, a c;`, trailing comma,
   `@layer;`) phantom naam se kram badal deti thi. Ab
   naam ka vyakaran sakht hai (`<ident> ('.' <ident>)*`,
   dot se chipka hua), galat roop fail-closed ullanghan
   hai aur kram mein nahi aata. Style rule ke andar
   `@layer` ghoshna bhi fail-closed hai.
3. **`@import layer()` asal grammar.** Naam wala layer
   `layer(naam)` hai; purana guard `layer b` ko naam
   wala layer maanta tha, jabki asal mein woh anonymous
   layer + anjaan media type `b` hai — import lagta hi
   nahi aur uska kaala override shield ban jaata tha.
   Wave 38 ka ek test case yahi galat syntax good maanta
   tha, woh `layer(b)` se sudhara gaya. Ab kram sakht
   hai: `layer`/`layer(naam)`, phir `supports(...)`,
   phir media. `layer()`, `layer (b)`, `layer(a . b)`,
   supports-pehle aur dohra layer shield nahi bante.
   Bare `layer print` anonymous layer + print media hai,
   ye sahi pehchana jaata hai.
4. **Shart wali ghoshna ka kram.** Purana guard har
   shart ke andar ki ghoshna anishchit maanta tha.
   Asal niyam: pakki shart (`@media print`, `all`,
   portrait — har print mahaul mein sach) ke andar ki
   ghoshna kagaz par pakki hai; screen-only ghoshna
   kagaz par kram banati hi nahi (purana guard use
   register karke galat kram se PASS de sakta tha);
   dark/supports ghoshna ka kram anishchit hai, us par
   shield nahi banta. Pehle se bane layer ko shart ke
   andar dobara ghoshit karna kram anishchit nahi karta.
   `@import` ka layer kram import ki sharton ke adheen
   hai — screen/dark/supports import kagaz par pakka
   kram nahi banata, print import banata hai; file na
   mile ya bahari ho tab bhi layer kram mein aata hai
   (ullanghan alag se fail-closed hai).
5. **Galat media query.** `@media print layer {}` aur
   `@import "p.css" print layer;` kabhi nahi lagte
   (browser "not all" maanta hai); purana guard type
   dekh kar use pakka print shield bana deta tha. Ab
   media query ka vyakaran jaancha jaata hai.

## Sahi vyavhaar jo pin kiya gaya

- Ghoshna kram istemal kram se upar hai; pehle istemal
  se bana kram baad wali ghoshna nahi badalti; dotted
  ghoshna parent ko pehle khada karti hai; naam
  case-sensitive hai.
- Bina-layer banam layered aur `!important` ulta kram
  sirf rang par nahi, `display:none`, `opacity`, CSS
  variable, `color-scheme` pin aur
  `print-color-adjust: exact` par bhi laagu hai.
  `revert-layer` guard naap nahi sakta — fail-closed.
- Nested layer: parent ke apne rule sublayer ko harate
  hain, `!important` mein ulta; dotted aur block ek hi
  layer hain; andar wala naam bahar nahi nikalta
  (`a` ke andar `a.b` matlab `a.a.b`); poora nested
  samooh apni top-level jagah par rehta hai.
- Layer ke andar `@media print`, anonymous layer (do
  anonymous ka kram, named ke andar anonymous), style
  rule ke andar nested `@layer`, aur `@import
  layer(a.b)` / anonymous import / imported file ke
  andar ka layer (vendor ke andar nested) — sab jaanche
  gaye.

## Asal page par leak

Koi nahi mila. Asal pages aur `styles.css` mein
`@layer` hai hi nahi (grep se jaancha), isliye kisi page
ka screen ya print CSS nahi badla. Badlaav sirf guard
core, nayi test file, ye doc, aur Wave 38 test ke ek
galat-syntax case ka sudhaar hai.

## Mutation proof

- `test/print-layer-wave39.test.mjs` ka mutation test
  saaf synthetic page mein chaar tarah ke layer leak
  daal kar guard fail, restore par pass saabit karta
  hai.
- Asal page par bhi asthaayi leak daal kar jaancha gaya:
  `poster.html` mein `@layer muta, mutb;` ke saath
  baad wale layer mein safed aur pehle layer mein print
  kaala daala — print guard fail hua (57 mein 1 fail,
  safed rang pakda gaya); file asal haalat mein restore
  ki (hash mila kar jaancha) — guard phir pass.

## Test count

- `node --test test/print-layer-wave39.test.mjs`:
  **9 tests, 9 pass**.
- Saare print tests ek saath (layer Wave 39 + cascade
  Wave 38 + contrast guard + print-qr scheme + print-qr):
  **98 tests, 98 pass**.
- Board/ledger/README numbers nahi badle, kuch push nahi
  hua, koi commit nahi.

## Sim ki seema (honest)

- Selector exact milaan par hai: zyada specific print
  override kam specific screen rang ko dhakta ho to bhi
  guard fail karega — jaan-boojh kar sakht, jhootha pass
  nahi deta. Layer specificity se upar hai, par alag
  selector ki buri declaration apne aap ullanghan hai.
- Anishchit parent layer ke sublayeron ka aapas ka kram
  pakka ho tab bhi guard shield nahi maanta
  (fail-closed; jhootha pass nahi, kabhi-kabhi jhootha
  fail ho sakta hai). Override bina shart rakho.
- Comment ko whitespace maana jaata hai, isliye
  `@layer a/**/.b` jaisa durlabh roop guard galat maan
  kar fail karega (browser use sahi maanta hai) —
  fail-closed hai, jhootha pass nahi.
- Inline style ka safed rang layered `!important` print
  override se bhi guard nahi maanta (Wave 37 se
  fail-closed hai).
- Emoji, canvas bitmap, JS se bane inline style aur
  shadow DOM ke adopted stylesheet guard ke bahar hain.
- Asal print UNTESTED hai: pehla asal print pilot se
  pehle kisi asal printer par karke dekhna hai (B&W,
  background graphics band karke bhi ek copy). Users 0,
  revenue ₹0, pilot gate 0/10.
