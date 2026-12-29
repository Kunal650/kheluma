# Export CSS Import — Wave 59 (Task 356)

Wave 58 ke uppercase `@IMPORT` fix ke aage `@import`
aur `url()` ke kinare jaanche: mixed-case, escaped,
`@import url()` roop, comment/string ke andar, nested
`@media`/`@layer`, `data:` URI, protocol-relative.
Sirf `src/exporter.js` ka external-scan hissa, naya
test aur ye doc chhua; board/ledger/README/CHANGELOG/
SW coordinator ke paas rahe. Real phone **UNTESTED** —
naap Node export se hai, asal phone par nahi. Users 0,
revenue ₹0, pilot gate 0/10 — koi fake claim nahi.

## Asal bug mile aur fix hue (`src/exporter.js`)

CSS ke liye regex scan ki jagah CSS-aware
`scanExternalCss` aaya (JS modules par purana regex
scan waisa hi hai). Ye comment/string alag padhta hai,
ident/string/`url()` value mein CSS escape decode
karta hai, phir URL parser jaisa normalize karke
(tab/newline hatein, kinare ke C0/space hatein)
jaanchta hai. Pehle ye sab scan se nikal kar export
ke `<style>` mein ghus jaate the aur
`externalRequests` 0 dikhta tha:

- **Escaped naam**: `@\69mport "https://…"`,
  `@i\mport`, poora escaped `@\69\6d\70\6f\72\74`,
  `u\72l(https://…)`, `image\2d set(…)` — CSS ident
  escape decode karke naam banta hai, browser load
  karta hai.
- **Escaped/ajeeb URL value**: `url("\68ttps://…")`,
  `url(https\3a\2f…)`, escaped `javascript:`,
  tab/newline-escape/C0 se chhupa scheme.
- **Scheme-only URL**: `url("https:evil.example")`
  aur `url("https:/evil.example")` mein `//` nahi tha,
  isliye regex chhoot jaata tha; `file://` base par
  (export file waisi hi khulti hai) ye asal
  `https://evil.example` banta hai. `ftp:`/`file:`/
  baaki scheme bhi ab reject hain (`data:`/`blob:`
  chalte hain).
- **Protocol-relative backslash roop**: decode ke
  baad `\\evil`, `/\evil`, `\/evil` aur escaped slash
  (`\2f \2f evil`) — URL parser inhein `//evil`
  maanta hai.
- **`cross-fade()`/`image()`/`src()`** string se load
  karte hain, scan mein the hi nahi; ab inke andar ki
  har string jaanchi jaati hai.

Ulta jhootha alarm bhi fix hua: comment/string ke
andar ka `@import`/`url()`/`image-set()` aur
`[href="https://…"]` selector pehle export rok dete
the, jabki woh kuch load nahi karte. Ab woh chalte
hain, comment output se gir jaata hai, string waisi
hi rehti hai.

## Policy (fail-closed, waisi hi)

- Har asal `@import` token reject — mixed-case,
  escaped, `@import"x.css"` (bina space),
  `@import/**/"x.css"`, `layer`/`supports()`/media
  wala, `data:`/relative bhi, aur nested
  `@media`/`@layer`/`@supports` ke andar bhi. Browser
  nested `@import` ignore karta hai, par output mein
  `@import` rakhkar "0 external" kehna saaf daava
  nahi, isliye reject hi rakha.
- `image-set()` har roop mein reject (purani policy,
  `data:` bhi).
- `url()` ke andar comment spec mein bad-url hai,
  phir bhi safe side use separator maan kar jaancha
  jaata hai.
- `@import-foo` (escaped hyphen samet), `@important`
  aur `@ import`/`@/**/import` (galat at-rule, load
  nahi) chalte hain; minify inhein `@import` nahi
  banaata, test mein band hai.
- `data:` URI chalta hai — unquoted/quoted, uppercase
  `DATA:`, escaped scheme `d\61ta:`, `cross-fade()`
  ke andar, aur quoted SVG data URI ke andar ka
  `href='https://…'` text bhi (image context mein
  woh load nahi karta). Relative/fragment/empty
  `url()` aur `blob:` pehle ki tarah chalte hain.

## Naap

Asal `styles.css` mein `@import`/`url()` hai hi nahi,
isliye `<style>` hissa byte-identical **2,523 B**
(test mein exact byte-check band hai). Demo export
**94,138 B**, largest template **96,225 B**, pin
**106 KiB (108,544 B)** waisa hi hai, largest pin se
**12,319 B** neeche hai, external requests har case
mein **0**, koi URL nahi, export deterministic.

## Tests

- `node --test test/export-css-import-wave59.test.mjs`
  → **8 pass, 0 fail** (naye).
- Sambandhit purane test bhi chalaaye:
  `exporter`, `security-wave5`, `security-wave26`,
  `export-css-wave56`, `export-css-layer-wave57`,
  `export-css-uppercase-wave58`, `export-regression`
  → **77 pass, 0 fail**.
- Poora suite aur board/ledger update coordinator ke
  paas hai.
