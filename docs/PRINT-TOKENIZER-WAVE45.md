# Print Tokenizer Aur — Wave 45 Task 288

> **Wave 47 sweep note:** neeche wali seema ("noscript ke andar ka style/link guard inert maanta hai") ab current nahi hai — Wave 46 Task 293 mein noscript leak-only jaancha jaata hai, CDATA/foreign/template ke aur kinare bhi band hue (`docs/PRINT-SCRIPT-ESCAPE-WAVE46.md`). Ye doc us samay ka record hai. Asal print ab bhi UNTESTED hai.

Wave 44 mein print guard ka meta scan asal browser
tokenizer model par gaya tha
(`docs/PRINT-META-WAVE44.md`). Is task mein tokenizer
ke aur kinare synthetic case se jaanche gaye — nakli
meta, comment/template/noscript ke andar meta,
attribute quoting roop, self-closing, uppercase,
duplicate meta, charset late — aur saath mein
style/link/inline ka regex scan bhi asal element
tokenizer par laya gaya, kyunki wahi kinare wahan bhi
chhed the.

**Sach board: users 0 · revenue ₹0 · cost ₹0 · pilot
gate 0/10. Asal print abhi UNTESTED hai** — ye
CSS-level sim hai, kagaz par kuch chhapa nahi hai.
Guard PASS hone se print PASS nahi hota; toner,
kagaz, printer-PC ki Hindi font, background-graphics
setting aur ek-page fit asal print par hi sach honge.
Is fix se koi kamai ka daava nahi hai.

## Chhed jo mile (purana guard sab par PASS deta tha)

Har chhed pehle synthetic case chala kar saabit kiya
gaya (purana guard PASS, jabki kagaz par safed ya
galat chhapta), phir `test/print-guard-core.mjs` mein
band kiya gaya. Meta wale chhed Wave 42 ke café jaal
se saabit hue: browser windows-1252 mein screen
`.caf<0xE9>` safed hai aur print `.caf<EF BF BD>`
kaala usse milta nahi, par guard galti se utf-8
decode kare to dono `.caf<U+FFFD>` ban kar nakli
shield PASS de deta tha.

1. **Script double-escape.** `<!--<script>` ke andar
   ka pehla `</script>` sirf double-escape khatm karta
   hai, script nahi — uske baad wala
   `<meta charset="utf-8">` nakli hai aur doosre
   `</script>` ke baad wala asal windows-1252 meta
   jeet-ta hai. Purana guard pehle `</script>` par ruk
   kar nakli meta ko asal maan leta tha. Nakli print
   shield bhi wahi script text hai. Ab script content
   asal escaped/double-escaped state machine se
   padha jaata hai (`scriptCloseIndex`). Pin:
   single-escape `</script>` asal ant hai, `<scriptx>`
   double-escape shuru nahi karta, `<!-->` abrupt
   hai, `-->` double-escape se bahar laata hai,
   `<script/>` raw-text hi hai.
2. **`<!-- x --!->` band comment hai.** `--!` ke baad
   `-` comment-end state mein jaata hai aur `->` band
   karta hai; uske baad wala meta/style asal hai.
   Purana regex `--!?>` dhundhta reh jaata tha. Pin:
   `--!- ` (space) band nahi karta.
3. **Bogus doctype pehle `>` par khatm hota hai.**
   `<!DOCTYPE html [ <!ENTITY x "y"> <meta ...> ]>`
   aur `<!DOCTYPE html "a> <meta ...>">` mein meta
   asal hai — HTML tokenizer mein `[ ]` subset ya
   aisi quote bogus doctype hai. Purana guard
   bracket-depth aur har quote ko subset maan kar
   meta nigal jaata tha. Ulta pin: PUBLIC/SYSTEM ke
   quoted identifier ke andar ka `>` doctype khatm
   nahi karta.
4. **Template ke baad late meta asal hai.** Template
   band hone ke baad head wahi rehta hai, par purana
   `seenTemplate` late meta ko hamesha ke liye rok
   deta tha. Template ke andar `<div>`, `<svg>` ya
   `</head>` bhi bahar ka head band nahi karte.
   Entity-space text (`&#32;`, `&Tab;`) aur null
   character token bhi head band nahi karte — purana
   guard `&#32;` ko text maan leta tha. Pin: `&nbsp;`
   aur `</br>` head band karte hain (late meta
   ghoshna nahi), `</p>` nahi karta.
5. **Kai ambiguous meta.** Noscript mein utf-8,
   template mein windows-1252 aur asal meta utf-8 ho
   to purana guard sirf pehli ambiguous ghoshna yaad
   rakhta tha aur asal se milne par PASS de deta tha
   — jo browser noscript ko nahi, template ko
   maanta hai, uske liye windows-1252 pehli ghoshna
   hai. Ab saari ambiguous ghoshnaayein ginni jaati
   hain aur asal se alag koi bhi ho to fail-closed
   ullanghan hai. Pin: template ke andar late meta
   (1024 ke baad) ambiguous nahi hai, noscript ke
   andar late meta fail-closed hai.
6. **Nakli style/link shield.** Style/link scan regex
   tha: attribute value ke andar ka
   `<style media="print">` ya `<link rel="stylesheet">`,
   bina-band `<script>`/`<template>`/`<noscript>` ke
   andar ka shield aur `<iframe>` ke andar ka shield
   sab asal maan liye jaate the, jabki browser unhe
   lagata hi nahi. Foreign `<link>`
   (`<svg><link rel="stylesheet">`) aur
   `rel="x-stylesheet"` bhi nakli shield the. Ab
   style/link/inline asal element tokenizer se aate
   hain (`scanHtmlElements`): tag attribute
   quote/entity/duplicate-first/uppercase asal niyam
   se banta hai, comment/doctype/bogus-comment/
   foreign-CDATA chhod diye jaate hain, raw-text
   content (iframe samet) skip hota hai,
   template/noscript ke andar ka tatva inert hai
   (bina-band ho to EOF tak), plaintext ke baad sab
   text hai, rel token se milta hai.
7. **Quote ke andar `>` ke baad asal rang chhup
   jaata tha.** `<style media="print" data-x=">">`
   ka safed print rang, `<link data-x=">" rel=
   "stylesheet" href="safed.css">`, textarea ka
   `data-x=">" style="color:#fff"` aur SVG text ka
   `data-x=">" fill="#ffffff"` — regex tag ko quote
   ke andar wale `>` par kaat deta tha aur guard
   PASS de deta tha. Tokenizer in sab ko asal
   padhta hai. Ulta pin: text/end-tag/attribute-value
   ka `style=` tatva nahi hai, duplicate
   style/fill/href/media attribute pehla jeet-ta hai.

Pin kiye gaye asal roop: uppercase `<META
CHARSET=WINDOWS-1252>`, attribute quoting ke roop
(ekal quote, `charset = "..."`, `<meta/charset=...>`,
`<meta charset=windows-1252 />`), duplicate meta
pehla jeet-ta hai, bogus/empty charset ke baad doosra
meta jeet-ta hai, `<meta charset=windows-1252/>` mein
slash label ka hissa hai isliye ghoshna nahi hai,
`<svg/>` ke baad meta asal hai, svg `<style>` (CDATA
lapeta samet) asal shield/leak hai,
foreignObject/annotation-xml ke andar link asal hai,
svg ke andar `<p>` breakout ke baad wala link asal
hai, `<style media="print"/>` raw-text shield asal
hai.

## Asal page par leak

Koi nahi mila. Saari 13 asal pages par naya guard
chalaya gaya — unresolved/missing 0, print ullanghan
0, inline ullanghan 0. Har page mein
`<meta charset="utf-8">` line 4 par asal hai.
Isliye kisi page ka screen ya print CSS nahi badla —
screen roop untouched. Badlaav sirf guard core, nayi
test file aur ye doc hai.

## Mutation proof

- `test/print-tokenizer-wave45.test.mjs` ka mutation
  test saaf synthetic page mein chaar tarah ke
  tokenizer leak (script double-escape meta,
  `--!->` ke baad meta, attribute ke andar nakli
  shield, quoted-`>` print safed style) daal kar
  guard fail, restore par pass saabit karta hai.
- Asal page par bhi asthaayi leak daal kar jaancha
  gaya: `poster.html` mein
  `.x-mut45{color:#fff !important}` daala — print
  guard fail hua (1 ullanghan pakda gaya); file asal
  haalat mein restore ki (sha256 hash `06dad051…`
  mila kar jaancha) — guard phir pass, 0 ullanghan.

## Test count

- `node --test test/print-tokenizer-wave45.test.mjs`:
  **9 tests, 9 pass**.
- Saare print sambandhit test ek saath (Wave 45 + 44
  + 43 + 42 + 41 + 40 + 39 + 38 + contrast guard +
  print-qr scheme + print-qr + checklist B&W sim +
  pilot checklist print docs): **193 tests, 193
  pass**.
- Board/ledger/README/CHANGELOG numbers nahi badle,
  kuch push nahi hua, koi commit nahi.

## Sim ki seema (honest)

- Bina BOM/meta/XML ghoshna wala page guard utf-8
  maanta hai; asal mein HTTP charset header, browser
  locale ya content-detection tay karta hai. Hamari
  har page mein meta charset hai, isliye ye seema
  asal pages par nahi lagti — nayi page bina meta
  charset ke mat banao. HTTP `Content-Type` charset
  header guard nahi dekh sakta (local file sim hai);
  woh meta par jeet-ta hai, isliye server par
  charset=utf-8 rehna chahiye.
- Noscript/template/foreign meta par guard
  fail-closed hai kyunki browser alag-alag maante
  hain. Noscript ke andar ka style/link guard inert
  maanta hai (scripting band ho to browser use laga
  sakta hai — asal page `index.html` ka noscript
  style sirf skeleton chhupata hai, rang nahi).
- `http-equiv=" content-type "` (space samet) aur
  uppercase `<?XML ...?>` ghoshna guard nahi maanta;
  spec ka pragma milaan exact hai aur XML ghoshna
  chhote aksharon mein hoti hai, par har browser ka
  meta scan is par ek jaisa hai ye jaancha nahi gaya
  — asal pages mein dono roop nahi hain.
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
