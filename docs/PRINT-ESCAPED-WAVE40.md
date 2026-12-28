# Print Escaped Kinare — Wave 40 Task 263

Wave 37 ka print guard (`docs/PRINT-GUARD-CSS-WAVE37.md`),
Wave 38 ka cascade model (`docs/PRINT-CASCADE-WAVE38.md`)
aur Wave 39 ka `@layer` kaam (`docs/PRINT-LAYER-WAVE39.md`)
property/at-rule/layer/media naam ke escape decode karta
tha (`col\6fr`, `@lay\65r`, `@media pr\69nt`), par
**value aur selector** ke escape nahi. Is task mein
escaped/encoded kinare synthetic case se jaanche gaye:
escaped property naam, escaped value/rang, escaped
selector/class, hex escape ke kinare (bina space
terminator), escaped `@media`/`print` shabd, comment ke
andar chhupa escape, aur string ke andar escape.

**Sach board: users 0 · revenue ₹0 · cost ₹0 · pilot gate
0/10. Asal print abhi UNTESTED hai** — ye CSS-level sim
hai, kagaz par kuch chhapa nahi hai. Guard PASS hone se
print PASS nahi hota; toner, kagaz, printer-PC ki Hindi
font, background-graphics setting aur ek-page fit asal
print par hi sach honge. Is fix se koi kamai ka daava
nahi hai.

## Chhed jo mile (purana guard sab par PASS deta tha)

Har chhed pehle synthetic case chala kar saabit kiya gaya
(purana guard PASS, jabki kagaz par safed/adrishya
chhapta), phir `test/print-guard-core.mjs` mein band
kiya gaya:

1. **Poori-escaped value.** Value jaisi hai waisi padhi
   jaati thi, isliye `color:\77\68\69\74\65` (white),
   `color:#\66\66\66` (#fff),
   `color:\72\67\62(255,255,255)` (rgb), var ka escaped
   fallback/paribhasha, gradient ka escaped kaala,
   `background-clip:te\78t` (gradient text) aur
   `filter:opacit\79(0.2)` (faded) — sab adrishya the.
   Aadha-escaped rang (`wh\69te`) anjaan-shabd keh kar
   fail hota tha, poora-escaped chupchaap nikal jaata
   tha. Ab declaration value ke escape decode hote hain
   — string ke andar ke nahi (`content:"\77hite"` rang
   nahi hai), aur ek hi baar (`\\77hite` escaped
   backslash hai, white nahi).
2. **Escaped `!important` aur keyword.** `!import\61nt`
   cascade mein ginna hi nahi jaata tha: print kaala
   `!important` ke baad wala safed `!import\61nt`
   kagaz par jeet-ta tha, guard PASS deta tha. Waisa
   hi `display:\62lock !import\61nt` print
   `display:none` ko hara deta tha, aur
   `color-scheme:light dar\6b` mein escaped dark pin
   ko jhootha light-only bana deta tha. Ab value decode
   ke baad ye sab asal keyword ki tarah ginne jaate
   hain — escaped `display:\6eone`, `exac\74` aur
   `\6cight` asal shield/pin bhi bante hain.
3. **Escaped selector/class.** `.x\:hover` class
   "x:hover" hai, `:hover` pseudo nahi — purana guard
   use print-adrishya maan kar safed rang PASS de deta
   tha. `:\72oot` ka `color-scheme:dark !important`
   bhi adrishya tha. Ulta, `.\78` aur `.x` ek hi class
   hain, isliye escaped print shield jhootha fail deta
   tha. Ab selector canonical roop mein aata hai:
   ident-safe akshar decode hota hai, baaki (colon,
   space, comma, brace) 6-ank canonical escape mein
   rehta hai taaki matlab na badle. Attribute string
   ka escape bhi decode hota hai
   (`[class="\78"]` = `[class="x"]`), aur escaped
   comma/brace selector soochi ya block nahi kholta.
4. **`@import` href ka escape.** `@import "w\.css"`,
   `"w\2e css"`, `url(\77.css)` aur `\75rl("w.css")`
   asal file `w.css` hain; purana guard file na milne
   par missing dekar imported safed rang jaanchta hi
   nahi tha. Ab href string/url escape decode hokar
   asal file jaanchi jaati hai. `@property --\69nk`
   ka naam bhi decode hota hai.
5. **Comment aur escape ka mel.** Comment tokenon ke
   beech separator hai (`@medi\61/**/print` asal
   `@media print` hai), par woh hex escape ko aage ke
   aksharon se jod nahi sakta: `color:\62/**/lack`
   "black" nahi hai, do ident hain aur value galat
   hai — nakli kaala shield nahi banna chahiye. Guard
   ab wahan sentinel rakhta hai jo token alag rakhta
   hai par ident nahi jodta. Comment ke andar ka
   escape comment khatm nahi karta; pehla `*/` hi
   khatm karta hai, browser ki tarah.

## Sahi vyavhaar jo pin kiya gaya

- Hex escape bina space terminator ke lalach se
  khaata hai: `\62ackground` background nahi hai
  (`\62a` ek codepoint hai, `a` hex ank hai),
  `\74ext` text nahi hai, `.\61bc` class "abc" nahi
  hai, `"w\2ecss"` file `w.css` nahi hai. Sahi roop
  terminator ke saath hai: `\61 bc`, `\74 ext`,
  `"w\2e css"`. CRLF ek hi terminator hai; do space
  mein dusra ident khatm kar deta hai. Newline ke
  baad wala escape, null (`\0`) aur surrogate wala
  naam property nahi banta.
- Escaped `@media`/`print`/`only`/`not`, feature naam
  aur unit (`max-widt\68`, `2000p\78`), `@supports`,
  `@keyframes`, `@page` aur `@property` — sab asal
  roop mein jaanche jaate hain; escaped `screen`
  kagaz par nahi lagta.
- String ke andar ka `}`, `/*` ya escaped quote rule
  khatm nahi karta; baad wala safed rang jaancha
  jaata hai. String ke andar ka escaped shabd rang
  nahi hai.
- Inline style aur presentation attribute
  (`fill="wh\69te"`) ke escaped rang bhi pakde jaate
  hain; inline escaped `display:\6eone` asal mein
  chhupata hai.

## Asal page par leak

Koi nahi mila. Asal pages aur `styles.css` ke CSS mein
backslash hai hi nahi (grep se jaancha; backslash sirf
JS stringon mein hai), isliye kisi page ka screen ya
print CSS nahi badla. Badlaav sirf guard core, nayi
test file aur ye doc hai.

## Mutation proof

- `test/print-escaped-wave40.test.mjs` ka mutation test
  saaf synthetic page mein paanch tarah ke escaped leak
  daal kar guard fail, restore par pass saabit karta
  hai.
- Asal page par bhi asthaayi leak daal kar jaancha
  gaya: `poster.html` mein
  `.x-mut40{color:\77\68\69\74\65}` aur
  `.y-mut40\:hover{color:#fff}` daala — print guard
  fail hua, dono safed rang pakde gaye; file asal
  haalat mein restore ki (hash mila kar jaancha) —
  guard phir pass.

## Test count

- `node --test test/print-escaped-wave40.test.mjs`:
  **10 tests, 10 pass**.
- Board/ledger/README numbers nahi badle, kuch push
  nahi hua, koi commit nahi.

## Sim ki seema (honest)

- Kuch galat roop guard jaan-boojh kar sakht maanta
  hai (fail-closed, jhootha pass nahi): `color:\#fff`
  aur `color:rgb\(255,255,255)` browser mein galat
  declaration hain, par decode ke baad guard unhe
  safed rang maan kar fail karta hai. `opacity` ke
  ank mein escape bhi aisa hi hai. Aisa CSS likho hi
  mat; guard use pass nahi dega.
- Selector exact milaan par hai (Wave 37 se): zyada
  specific print override kam specific screen rang ko
  dhakta ho to bhi guard fail karega.
- Emoji, canvas bitmap, JS se bane inline style aur
  shadow DOM ke adopted stylesheet guard ke bahar
  hain.
- Asal print UNTESTED hai: pehla asal print pilot se
  pehle kisi asal printer par karke dekhna hai (B&W,
  background graphics band karke bhi ek copy). Users
  0, revenue ₹0, pilot gate 0/10.
