# Print Guard: CSS Kinare — Wave 37 Task 248

> **Wave 39 sweep note:** neeche wala cascade model (winner =
> `!important`, phir order) Wave 38 Task 253 mein badal gaya hai —
> ab har rule ke saath certainty (pakka / shart wala) hai, aur
> shart wala print override shield nahi maana jaata
> (`docs/PRINT-CASCADE-WAVE38.md`). Ye doc us samay ka record hai;
> asal print ab bhi UNTESTED hai.

Wave 35 ka print contrast guard
(`docs/PRINT-CONTRAST-GUARD-WAVE35.md`) aur Wave 36 ki
auto-discovery (`docs/PRINT-GUARD-NEW-PAGE-WAVE36.md`) ke
baad is task mein CSS ke kinare (edge cases) jaanche gaye:
`@media print` ke andar nested rules, CSS variables print
mein, `!important`, linked stylesheet ke andar `@import`,
inline style print par, dark-mode rang print mein leak, aur
background-graphics band hone par safed text.

**Sach board: users 0 · revenue ₹0 · cost ₹0 · pilot gate
0/10. Asal print abhi UNTESTED hai** — ye CSS-level sim hai,
kagaz par kuch chhapa nahi hai. Guard PASS hone se print
PASS nahi hota; toner, kagaz, printer-PC ki Hindi font,
background-graphics setting aur ek-page fit asal print par
hi sach honge. Is fix se koi kamai ka daava nahi hai.

## Chhed jo mile (purana guard sab se dhokha khata tha)

Har chhed pehle purane guard par synthetic case chala kar
saabit kiya gaya (ullanghan-soochi khaali aayi), phir band
kiya gaya:

1. **Media query leak.** Purana guard sirf `@media print`
   block padhta tha, baaki saare `@media`/`@supports` block
   phenk deta tha. Isliye ye sab adrishya the:
   `@media (prefers-color-scheme: dark)` ke rang (dark-mode
   print par bhi lag sakta hai), `@media all`, `@media only
   print` ke andar ke bure rang, `@media screen, print`,
   `@media not screen`, `@supports`/`@layer` ke andar ke
   rang, `@media (max-width: 2000px)` / `(min-width: 100px)`
   (A4 chaudaai par lagte hain). Ab har media query classify
   hoti hai — print-only, leak (kagaz par lag sakta hai), ya
   screen-only (A4 par nahi lagta: `max-width: 640px`,
   `hover: hover`, landscape) — aur leak rangon ko wahi
   mapdand paar karna padta hai ya print override chahiye.
2. **Rang ke roop.** Sirf hex naapa jaata tha. Named rang
   (`color: white`), `rgb()`/`hsl()`, alpha hex
   (`#00000040` = halka grey), `rgba()`, bade-akshar
   property (`COLOR:`), `transparent` text,
   `-webkit-text-fill-color` safed, `opacity` se faded text
   — sab nikal jaate the. Ab ye sab naape jaate hain (alpha
   safed kagaz par composite karke). Jo rang guard naap
   nahi sakta (`oklch`, `lab`, `color-mix`, `light-dark`,
   system rang jaise `CanvasText`) woh fail-closed
   ullanghan hai, chupchaap pass nahi.
3. **CSS variables.** `--ink2` (ank wala naam) adrishya tha;
   print block mein var ki nayi paribhasha
   (`@media print { :root { --ink: #fff } }`) dikhti hi
   nahi thi; scoped var (`.card { --ink: #fff }`) baad wali
   `:root` paribhasha se dhak jaata tha; bina-paribhasha
   `var(--x)` bhi pass tha. Ab var cascade + scope ke saath
   resolve hota hai, fallback tabhi jab paribhasha na ho,
   `@property` ki `initial-value` bhi paribhasha hai.
4. **Cascade.** Screen `color: #fff !important` print
   override ko hara deta hai, aur print block ke **baad**
   wala screen rule bhi jeet-ta hai — purana guard sirf
   override ki maujoodgi dekhta tha. Chhupana bhi aisa hi
   tha: `display: block !important` print `display: none`
   ko hara de to rang dikhta hai, guard use chhupa maan
   leta tha. Ab har (selector, family) ka asal winner
   (`!important`, phir order) naapa jaata hai.
5. **Nested rules aur string.** Nested selector (`&`,
   andar wala rule, rule ke andar `@media print`) purane
   regex se aadha-adhura banta tha; `content: "}"` ke baad
   wala rang gayab ho jaata tha. Ab asal parser hai
   (string/comment/nesting samajh kar).
6. **`@import`.** Comment-trick (`@import/*c*/"x.css"`) aur
   bina-semicolon wala `@import` fail-closed jaanch se
   nikal jaata tha. Local `@import` pehle bina jaanche fail
   hota tha; ab woh asal mein resolve hokar jaancha jaata
   hai — linked stylesheet ke andar wala bhi, usi folder ke
   hisaab se, media query (`@import "p.css" print`) samet.
   Bahari (http/data) import, gayab file, cycle aur der se
   aaya `@import` (browser ignore karta hai) fail-closed
   hain. Ek aur jaal: imported print rule cascade order
   mein pehle aata hai, isliye bina `!important`/zyada
   specificity ke baad wala base rule use hara deta hai —
   guard ab ye bhi pakadta hai.
7. **Inline style.** Single-quote, bina-quote, entity
   (`color&#58;#fff`), named/var rang aur `opacity` wala
   inline style adrishya tha. Ab teeno quote roop, entity,
   saare rang roop aur presentation attribute (`fill`,
   `stroke`, `bgcolor`, `text`) jaanche jaate hain.
8. **Background family.** `background-color: #fff` override
   gradient `background-image` ko nahi hatata — purana
   guard use dhaka maan leta tha. Ab rang aur image family
   alag hain; `background: #fff` shorthand dono dhakta hai.
   `background-clip: text` (gradient text) bhi fail hai —
   background graphics band hon to text gayab hota hai.
9. **`color-scheme`.** Dark UA rang (form control,
   scrollbar) print mein leak ho sakte hain. Ab har page
   par `color-scheme: light` pinned hona guard jaanchta hai.

## Asal page par mila leak (fix kiya)

- **Checked checkbox ka tick** (`pilot-pack.html`,
  `scorecard-tally.html`) print mein kaala fill tha par
  `print-color-adjust: exact` nahi tha — background
  graphics band hon to tick gayab, checked/unchecked ek
  jaise dikhte. Dono jagah exact joda; guard ka kaala-fill
  apvaad ab `.bar-fill` ke saath `:checked` tick ko bhi
  exact ke saath hi maanta hai.
- **index/verify ka disabled button** screen par
  `opacity: .45` se faded tha aur print mein halka grey
  (~3.4:1) chhapta. `styles.css` ke print block mein
  `button:disabled { opacity: 1; }` joda. Tracker/backup
  mein wahi button print-hidden container mein hai —
  allowlist mein joda gaya (container ki jaanch ke saath).
- **`color-scheme: light` gayab tha** `styles.css`
  (index/verify), `pilot-pack.html` aur
  `scorecard-tally.html` par (baaki 10 pages par tha) —
  teeno jagah joda. Screen roop par koi asar nahi, sirf
  UA rang light pinned hue.

Iske alawa kisi page ka screen/print rang nahi badla —
baaki badlaav sirf guard test file mein hai.

## Mutation proof

Guard file ke andar synthetic tests har chhed ko dobara
daal kar fail hona saabit karte hain (media leak, rang
roop, var, cascade, nested, inline, `@import` — kul 8 naye
synthetic test). Iske alawa asal page par asthaayi galti
daal kar bhi jaancha gaya (neeche "Test count" ke saath
report mein): galti daalo → guard fail → restore → pass.

## Test count

- `node --test test/print-contrast-guard.test.mjs`:
  **57 tests, 57 pass** (Wave 36 ke 49 + 8 naye
  synthetic kinare test).
- Board/ledger/README numbers nahi badle, kuch push nahi
  hua, koi commit nahi — sirf guard test, ye doc, aur upar
  wale teen chhote CSS fix chhue.

## Sim ki seema (honest)

- Selector exact milaan par hai: `.wrap .x` print override
  akele `.x` ko nahi dhakta (fail-closed), aur zyada
  specific screen rule ko kam specific print override
  dhakta ho to bhi guard fail karega — ye jaan-boojh kar
  sakht hai, jhootha pass nahi deta.
- Media feature A4 portrait maan kar classify hote hain
  (chaudaai ~700–794px). User landscape ya doosra kagaz
  chune to `max-width` wale kuch rule alag lag sakte hain.
- Emoji, canvas bitmap, JS se bane inline style aur JS
  template ke andar ke rang (`fill="${dark}"`) guard ke
  bahar hain. `box-shadow`/`text-shadow` ke rang sajawati
  maan kar nahi naape jaate. `color: inherit` /
  `currentColor` parent par chhoda jaata hai (parent ka
  rang khud jaancha jaata hai).
- Inline rang ko print `!important` rule se dhakna guard
  nahi maanta (fail-closed) — inline rang khud mapdand
  paar kare.
- Asal print UNTESTED hai: pehla asal print pilot se pehle
  kisi asal printer par karke dekhna hai (B&W, background
  graphics band karke bhi ek copy). Users 0, revenue ₹0.
