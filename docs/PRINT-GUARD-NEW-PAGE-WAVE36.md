# Print Guard: Naya Page Auto-Discovery — Wave 36 Task 243

Wave 35 ka print contrast guard
(`docs/PRINT-CONTRAST-GUARD-WAVE35.md`,
`test/print-contrast-guard.test.mjs`) sab 13 pages par tha.
Is task mein jaancha gaya: nayi `.html` page judne par guard
use apne aap pakadta hai, ya list haath se badalni padti hai?

**Sach board: users 0 · revenue ₹0 · cost ₹0 · pilot gate
0/10. Asal print abhi UNTESTED hai** — ye CSS-level sim hai,
kagaz par kuch chhapa nahi hai. Guard PASS hone se print
PASS nahi hota; toner, kagaz, printer-PC ki Hindi font,
background-graphics setting aur ek-page fit asal print par
hi sach honge. Is fix se koi kamai ka daava nahi hai.

## Pehle kya tha (jaancha gaya)

1. **List haath se likhi thi.** `PAGES` array mein 13 pages
   haath se the. Nayi root page judne par ek test
   (`readdirSync(root)` se list milaan) fail hota tha — matlab
   guard fail-closed to tha, par list haath se badalni padti
   thi, aur fail ka kaaran "list purani hai" tha, "page mein
   print CSS nahi hai" nahi.
2. **Subfolder wali page guard ko dikhti hi nahi thi.**
   Milaan sirf root ki `.html` files se hota tha
   (non-recursive). `kuch/page.html` bina print CSS ke chup-
   chaap nikal jaati — koi test fail nahi hota.
3. **Linked CSS haath se batani padti thi.** Sirf
   index/verify ke liye `cssFile: 'styles.css'` haath se
   likha tha; koi nayi page apni stylesheet `<link>` kare to
   guard woh CSS padhta hi nahi tha (aur cssFile wali page ka
   inline `<style>` bhi chhoot jaata tha).

## Fix: auto-discovery (sirf guard test file badli)

`test/print-contrast-guard.test.mjs` mein:

- **Pages auto-discover hote hain** — repo ki har `.html`
  file, subfolder samet, sirf `node_modules/` aur `.git/`
  chhod kar. Nayi page kahin bhi jude, woh apne aap wahi
  contrast (text 7:1, lakeer 4.5:1, background safed),
  `@media print` maujoodgi, `@page` A4 aur overflow tests
  se guzregi. List chhune ki zaroorat nahi.
- **`PAGE_OVERRIDES` sirf per-page khaas jaankari hai**
  (hidden allowlist, tick/checkbox selector). Override na
  ho to default `hidden: {}` ke saath page phir bhi guard
  mein hai. Purana override (disk par page hi nahi) ab test
  fail karta hai, chupchaap pada nahi rehta.
- **CSS bhi apne aap padhi jaati hai** — inline `<style>`
  aur linked local stylesheet dono (`<link
  rel="stylesheet">`, page ke folder ke hisaab se resolve).
  index/verify ka `styles.css` ab `cssFile` haath se nahi,
  unke `<link>` se milta hai. `media="print"` wali CSS
  print-only aur `media="screen"` wali kagaz se bahar maani
  jaati hai.
- **Fail-closed raaste band:** bahari (http/https) stylesheet
  ya `@import` guard jaanch nahi sakta, isliye woh test fail
  karta hai (local CSS rakho). Linked file disk par na ho to
  bhi fail. Inline `style="..."` ke rangon par bhi wahi
  mapdand lagta hai, kyunki print CSS unhe override nahi
  kar sakti.
- **Tick/checkbox jaanch bhi auto:** nayi page mein ☐ ke
  ≥10 khane hon to tick-box size test, `type="checkbox"` ho
  to checkbox print test (default selector
  `input[type="checkbox"]`) apne aap lagta hai — override
  sirf khaas selector ke liye chahiye.

Nayi page jodne wale ke liye niyam wahi hai jo Wave 35 mein
tha: `@page` A4, `@media print` block, print-effective rang
mapdand ke andar. Ab ye niyam test khud laagu karta hai,
list yaad rakhne par nirbhar nahi hai.

## Mutation proof

Asthaayi nayi page bina print CSS ke banayi gayi (halka text
`#8aa892`, hara background `#2e9e5b`, na `@media print`, na
`@page`) — ek root par, ek subfolder mein — aur guard
chalaya gaya:

- Dono pages apne aap discovery mein aayin (tests 49 se
  badh kar 55 hue), bina list chhuye.
- Har page 2 test fail hui: print-effective contrast aur
  `@page`/overflow. Kul 4 fail, baaki 51 pass.
- Phir dono asthaayi pages hata di gayin — repo mein kuch
  nahi chhoda gaya. Hataane ke baad guard phir 49/49 pass.

Yahi jaanch ab test file ke andar synthetic roop mein bhi
hai (asthaayi nakli repo temp folder mein: root + subfolder
ki bina-print-CSS pages fail, sahi print CSS wali nayi page
pass, linked local CSS padhi gayi, bahari CSS fail-closed,
`node_modules` wali page discovery se bahar), taaki
auto-discovery aage bhi toote to test pakde.

## Test count

- `node --test test/print-contrast-guard.test.mjs`:
  **49 tests, 49 pass** (Wave 35 ke 48 + 1 naya synthetic
  auto-discovery test; list-milaan test discovery test se
  badla).
- Board numbers nahi badle, kuch push nahi hua — sirf
  `test/print-contrast-guard.test.mjs` aur ye doc chhue.

## Sim ki seema (honest)

- Wave 35 wali seemaayein waisi ki waisi hain: `max-width`
  media query wale screen niyam sim mein nahi gine jaate;
  emoji, QR SVG ke andar ke rang, canvas bitmap aur JS se
  bane inline style guard ke bahar hain.
- Discovery har `.html` ko page maanta hai — agar kabhi
  jaan-boojh kar koi test-fixture HTML repo mein rakhi
  jaye, use bhi print CSS chahiye hoga ya guard fail hoga.
  Ye fail-closed vyavhaar jaan-boojh kar hai.
- Asal print UNTESTED hai: pehla asal print pilot se pehle
  kisi asal printer par karke dekhna hai (B&W, background
  graphics band karke bhi ek copy). Users 0, revenue ₹0.
