# Print Script Escape Aur — Wave 46 Task 293

Wave 45 mein style/link/inline asal element
tokenizer par aaya tha (`docs/PRINT-TOKENIZER-WAVE45.md`),
Wave 41 mein raw-text tatva ke andar nakli shield
band hua tha (`docs/PRINT-ESCAPE-WAVE41.md`) aur
Wave 38 mein cascade model sakht hua tha
(`docs/PRINT-CASCADE-WAVE38.md`). Is task mein
script/style raw-text escape ke naye roop,
comment/CDATA/textarea/title ke andar nakli shield,
template/noscript aur CSS escape ke aur roop
synthetic case se jaanche gaye.

**Sach board: users 0 · revenue ₹0 · cost ₹0 · pilot
gate 0/10. Asal print abhi UNTESTED hai** — ye
CSS-level sim hai, kagaz par kuch chhapa nahi hai.
Guard PASS hone se print PASS nahi hota; toner,
kagaz, printer-PC ki Hindi font, background-graphics
setting aur ek-page fit asal print par hi sach honge.
Is fix se koi kamai ka daava nahi hai.

## Chhed jo mile (purana guard sab par PASS deta tha)

Har chhed pehle synthetic case chala kar saabit kiya
gaya (purana guard PASS, jabki kagaz par safed
chhapta), phir `test/print-guard-core.mjs` mein
band kiya gaya:

1. **CDATA lapeta sirf SVG style mein asal hai.**
   HTML `<style media="print"><![CDATA[.x{color:#000}]]></style>`
   ka rule browser phenk deta hai (CDATA wahan CSS
   text hai), par purana guard lapeta khol kar use
   kaala shield maan leta tha. Ulta, SVG style mein
   mila-jula text/CDATA/comment jud kar CSS banta
   hai — `<svg><style>/*c*/<![CDATA[.x{color:#fff}]]></style>`
   ka safed leak purane guard ko dikhta hi nahi tha,
   aur CDATA/comment ke andar ka `</style>` ant
   nahi hai (uske peeche chhupa shield nakli hai,
   uske baad wala asal rule leak hai). MathML
   `<style>`/`<script>` aam foreign tatva hain (CSS
   nahi lagta, bachche parse hote hain), SVG
   script/style self-closing khaali hai (HTML wala
   raw-text hi rehta hai), aur SVG script mein bhi
   double-escape chalta hai. Pin: HTML CDATA wala
   safed rule bhi phenka jaata hai (leak nahi),
   textarea/title ke andar shield nakli hai,
   `<listing>` ke andar style asal hai.
2. **Noscript raw-text hai, aur leak-only jaancha
   jaata hai.** Scripting chalu ho to noscript
   content raw text hai — comment/script/textarea
   ke andar ka pehla `</noscript>` hi asal ant hai
   aur uske baad wala safed style lagta hai; purana
   depth model use inert maan kar PASS de deta tha.
   Template ke andar noscript ke peeche chhupa
   `</template>` bhi template band nahi karta, isliye
   baad wala shield template ke andar hi rehta hai.
   Scripting band ho to noscript ke andar ka
   style/link/inline lagta hai, isliye ab woh
   leak-only jaancha jaata hai: andar ka bura rang
   ullanghan hai, andar ka kaala bahar ke safed ka
   shield kabhi nahi banta, aur andar ka shield
   andar ke leak ko dhak sakta hai (alag cascade).
3. **Foreign template/noscript aur integration
   namespace.** SVG/MathML ke andar `<template>`/
   `<noscript>` aam foreign tatva hain — andar ka
   style lagta hai, purana guard use inert maan
   leta tha. Integration point namespace se hai:
   svg mein foreignObject/desc/title, math mein
   annotation-xml (encoding text/html) aur MathML
   text integration point (mi/mo/mn/ms/mtext).
   Math desc/title aur svg annotation-xml ke andar
   ka link nakli shield tha; mtext/mi ke andar ka
   asal stylesheet link aur CDATA-bogus-comment ke
   baad wala style adrishya leak tha. Pin: mtext ke
   andar template inert hai, bina-encoding
   annotation-xml ka link foreign hai, svg desc ka
   link asal hai.
4. **Select ke andar ignore token.** In-select
   insertion mode mein style/link/base/meta token
   browser ignore karta hai — wahan ka print shield
   nakli tha. Title/noscript/xmp/plaintext select
   mein raw-text bhi nahi bante, isliye unke peeche
   ka `</select>` asal ant hai aur baad wala safed
   style lagta hai. Script/template select mein
   chalte hain (template ke andar ka shield phir bhi
   inert hai); input/keygen/textarea select band
   karke asal tatva bante hain. Pin: select ke andar
   safed style bhi ignore hai (leak nahi), select ke
   andar ka base tatva nahi hai.
5. **Shadowroot template aur nested document.**
   `<template shadowrootmode="open">` ke andar ka
   style shadow text par lag kar kagaz par chhapta
   hai; guard shadow cascade naap nahi sakta, isliye
   open/closed dono fail-closed ullanghan hain
   (galat mode wala template aam inert hai).
   Iframe srcdoc/src, object data aur embed src ka
   nested document bhi kagaz par chhapta hai aur
   guard uske rang dekh nahi sakta — fail-closed.
6. **`<base href>` stylesheet ka raasta badalta
   hai.** Pehla asal base uske baad wale link aur
   inline `@import` ka raasta badal deta hai;
   purana guard hamesha page ke folder se padhta
   tha, isliye `sub/` wali safed sheet ke peeche
   root wali kaali shield PASS de deti thi. Doosra
   base ignore hota hai, link ke baad wala base us
   link par nahi lagta, template/select ke andar ka
   base tatva nahi hai, bahari base stylesheet ko
   bahari bana deta hai, aur noscript ke andar ka
   base fail-closed hai (scripting band ho to woh
   raasta badal sakta hai).
7. **Presentation attribute aur CSS CDO/CDC.**
   `<font color="#ffffff">`, `<body link="#ffffff">`
   aur SVG `color`/`stop-color` (fill="currentColor"
   ke peeche chhupa safed samet) jaanche nahi jaate
   the. CSS top-level par CDO/CDC (`<!--`/`-->`)
   ruleon ke beech ignore hota hai — wahan ka shield
   asal hai, purana guard jhootha fail deta tha;
   `@media` ke andar CDO asal nahi hai, wahan ka
   shield nakli hi rehta hai. Pin: escaped at-rule
   naam (`@\6d edia`, `@pag\65` margin-box) aur
   nested `&`/`@media` rule asal roop mein jaanche
   jaate hain.

## Asal page par leak

Koi nahi mila. Saari 13 asal pages par naya guard
chalaya gaya — unresolved/missing/external 0, print
ullanghan 0, inline ullanghan 0. Asal pages mein
base/shadowroot/iframe/font/select-shield jaisa kuch
hai hi nahi (select sirf index.html mein khaali/
option wale hain, noscript style sirf skeleton
chhupata hai). Isliye kisi page ka screen ya print
CSS nahi badla — screen roop untouched. Badlaav
sirf guard core, nayi test file aur ye doc hai.

## Mutation proof

- `test/print-script-escape-wave46.test.mjs` ka
  mutation test saaf synthetic page mein chaar tarah
  ke escape leak (HTML CDATA nakli shield, noscript
  comment-ant ke baad safed style, select ke andar
  nakli shield, base href se safed sheet) daal kar
  guard fail, restore par pass saabit karta hai.
- Asal page par bhi asthaayi leak daal kar jaancha
  gaya: `poster.html` mein `.x-mut46{color:#fff}` ke
  saath CDATA nakli shield aur select nakli shield,
  aur noscript comment-ant ke baad `.y-mut46`
  safed style daala — print guard fail hua (2
  ullanghan pakde gaye); file asal haalat mein
  restore ki (sha256 hash `06dad051…` mila kar
  jaancha) — guard phir pass, 0 ullanghan.

## Test count

- `node --test test/print-script-escape-wave46.test.mjs`:
  **10 tests, 10 pass**.
- Saare print sambandhit test ek saath (Wave 46 + 45
  + 44 + 43 + 42 + 41 + 40 + 39 + 38 + contrast
  guard + print-qr scheme + print-qr + checklist
  B&W sim + pilot checklist print docs): **203
  tests, 203 pass**.
- Board/ledger/README/CHANGELOG numbers nahi badle,
  kuch push nahi hua, koi commit nahi.

## Sim ki seema (honest)

- Noscript ab dono mahaul mein fail-closed hai
  (scripting chalu: raw-text ant; band: leak-only
  scan), par noscript ke andar ka meta ab bhi
  ambiguous fail-closed hai kyunki browser alag-alag
  maante hain. Frameset document, `font-size:0`/
  `content-visibility:hidden` jaisi adrishya-text
  chaal aur `all:unset` print override guard ke
  bahar hain — aisa CSS likho hi mat.
- Shadow DOM, nested document (iframe/object/embed)
  aur noscript ke andar ka base guard naap nahi
  sakta, isliye woh hamesha fail-closed hain, chahe
  asal rang sahi hi kyun na ho.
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
