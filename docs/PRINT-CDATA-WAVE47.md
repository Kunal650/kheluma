# Print CDATA Aur — Wave 47 Task 298

> **Wave 49 sweep note:** neeche wala namespace-stack model
> Wave 48 Task 304 mein aur sakht hua
> (`docs/PRINT-NAMESPACE-WAVE48.md`) — mglyph/malignmark,
> foreign end tag integration ke peeche, template-noscript
> seema, integration ignore token aur meta namespace ke chhed
> wahi band hue; neeche ka model akela current nahi hai. Ye
> doc us samay ka record hai. Asal print ab bhi UNTESTED hai.

Wave 46 mein CDATA sirf SVG style mein asal hua tha
aur HTML style ka CDATA lapeta nakli shield band hua
tha (`docs/PRINT-SCRIPT-ESCAPE-WAVE46.md`). Is task
mein CDATA ke aur roop synthetic case se jaanche
gaye: HTML mein CDATA bogus comment, foreign mein
asal CDATA, aadha CDATA, CDATA ke andar style/script,
nested CDATA, galat band, aur namespace badlaav
(integration point, breakout, template ke andar
foreign, galat band integration). Namespace ab
`test/print-guard-core.mjs` mein poore element stack
se tay hota hai — foreign bachcha, integration point
aur HTML tatva sab ginne jaate hain, end tag asal
niyam se band hota hai.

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

1. **Template ke andar foreign CDATA asal hai.**
   `<template><svg><![CDATA[> </template>` ke peeche
   chhupa print shield template ke andar hi rehta
   hai — CDATA ke andar ka `</template>` band nahi
   karta. Purana guard template ke andar foreign
   frame banata hi nahi tha, CDATA ko bogus comment
   maan kar pehle `>` ke baad `</template>` asal
   maan leta tha aur shield ko asal shield gin
   leta tha. Math ke saath bhi wahi tha, aur HTML
   template ke andar foreign template ke baad wala
   shield bhi inert hai. Pin: template ke andar
   desc integration hai, wahan CDATA bogus comment
   hai — `</template>` asal band hai aur shield
   asal hai; breakout (`svg>p`) ke baad bhi wahi
   hai; bina-band svg template band hone par frame
   gir jaata hai, baad wala shield asal hai.
2. **SVG style ke andar integration CDATA bogus
   comment hai.** `<svg><style media="print"><desc>
   <![CDATA[.x{color:#000}]]></desc></style>` ka
   kaala rule CSS text nahi hai — desc/foreignObject
   integration point hai, wahan CDATA bogus comment
   banta hai. Purana guard style ke andar har CDATA
   lapeta khol kar nakli shield asal maan leta tha;
   math mtext ke saath bhi wahi tha, aur desc>div
   ke peeche `</desc>` ignore hone par bhi. Pin:
   desc ka aam text descendant hai, `<g>` ke andar
   CDATA asal hai, desc ke andar nested svg style
   ka CDATA asal shield hai.
3. **SVG style breakout aur nakli ant.** Style ke
   andar breakout tag (`<style><p>`) style ko wahi
   band kar deta hai — baad ka CDATA bogus comment
   hai, kaala text CSS nahi hai. Ulta, integration
   ke peeche ka `</style>` special tatva ki wajah
   se ignore hai: `<style><desc></style>.x{color:
   #fff}</desc></style>` mein style aage chalta hai
   aur safed text asal leak hai; desc>div, desc ke
   andar asal HTML style ke baad wala text, aur
   math style ke band hone ke baad wala text bhi
   waisa hi leak tha. Pin: breakout ke baad link
   asal shield hai aur CDATA-bogus-comment ke baad
   wala safed style leak hai.
4. **SVG style text ke aur roop.** Aam text mein
   entity decode hoti hai — `.x{color&#58;#fff}`
   SVG style mein asal safed rule hai (CDATA ke
   andar entity decode nahi hoti, woh rule phenka
   jaata hai, pin hai). HTML template ka text style
   ka descendant nahi hai, wahan ka kaala shield
   nakli tha (foreign template ka text descendant
   hai, pin hai). Integration ke andar ka asal
   `<link>`/`<base>`/`<noscript>` style ke text
   mein dikhta hi nahi tha — safed sheet, base se
   badla raasta aur noscript link leak chhup
   jaata tha; ab woh nested tatva ke roop mein
   alag se jaancha jaata hai. Pin: select/template
   ke andar ka link tatva nahi hai.
5. **Integration galat band.** Integration ke andar
   khule special tatva ke peeche end tag ignore
   hai: `desc>div`/`desc>p` mein `</desc>`,
   `mtext>div` mein `</mtext>` aur
   `foreignObject>div` mein `</foreignObject>`
   band nahi karta — CDATA bogus comment hi rehta
   hai aur uske baad wala safed style asal leak
   hai. Purana guard frame gira kar CDATA ko asal
   maan kar leak chhupa deta tha. Pin: span ke
   peeche `</desc>` asal band hai (CDATA asal,
   shield chhupa hai), p ko div band kar deta hai,
   aur galat band ke baad link asal shield hai
   kyunki integration abhi khula hai.
6. **Meta scan mein CDATA namespace.** Integration
   point (svg desc, math mtext) aur breakout
   (`svg>p`) ke baad CDATA bogus comment hai —
   pehle `>` ke baad wala `<meta charset=
   "windows-1252">` ghoshna hai (café jaal: guard
   utf-8 maan kar nakli shield PASS de deta tha).
   desc>div ke peeche `</desc>` ignore hone par
   bhi wahi tha. SVG script ke CDATA ke andar ka
   `</script>` ant hai, uske baad wala meta ghoshna
   hai. Pin: asal foreign CDATA ke andar meta text
   hai, ghoshna nahi hai.

Pin kiye gaye CDATA roop (chhed nahi the, ab test
mein bandhe hain): HTML mein CDATA bogus comment
(pehle `>` ke baad safed style leak), foreign mein
aadha/lowercase/null wala CDATA bhi bogus comment,
nested CDATA pehle `]]>` par band, galat band
(`]] >`, `]]x>`, `]]]]>`) ke peeche shield chhupa,
khaali CDATA ke baad shield asal, comment ke
andar/bahar CDATA, script/noscript/select ke andar
CDATA ke peeche ka ant asal, galat namespace ke
integration point (math title, svg mtext, math
foreignObject, space wala/dusra encoding) ke
peeche shield chhupa, self-closing svg/foreignObject
ke baad CDATA bogus/asal, bina-band CDATA wala SVG
style safed rule asal leak, aur HTML style mein
CDATA lapeta har CSS roop mein (`;`, `@media`,
`]]>` ke baad rule, khaali, `}`, comment) nakli
shield hai jabki wahi lapeta safed rule bhi phenka
jaata hai.

## Asal page par leak

Koi nahi mila. Saari asal pages par naya guard
chalaya gaya — unresolved/missing/external 0, print
ullanghan 0, inline ullanghan 0. Asal pages mein
CDATA/template-foreign/integration jaisa kuch hai
hi nahi (svg sirf QR wala hai, rect/path
self-closing). Isliye kisi page ka screen ya print
CSS nahi badla — screen roop untouched. Badlaav
sirf guard core, nayi test file aur ye doc hai.

## Mutation proof

- `test/print-cdata-wave47.test.mjs` ka mutation
  test saaf synthetic page mein chaar tarah ke
  CDATA leak (template-foreign CDATA nakli shield,
  SVG style desc CDATA nakli shield, galat band
  desc ke baad safed style, SVG style entity safed
  rule) daal kar guard fail, restore par pass
  saabit karta hai.
- Asal page par bhi asthaayi leak daal kar jaancha
  gaya: `poster.html` mein `.x-mut47{color:#fff}`
  ke saath template-svg CDATA nakli shield aur
  galat band desc ke baad `.y-mut47` safed style
  daala — print guard fail hua (2 ullanghan pakde
  gaye); file asal haalat mein restore ki (sha256
  hash `06dad051…` mila kar jaancha) — guard phir
  pass, 0 ullanghan.

## Test count

- `node --test test/print-cdata-wave47.test.mjs`:
  **10 tests, 10 pass**.
- Saare print sambandhit test ek saath (Wave 47 +
  46 + 45 + 44 + 43 + 42 + 41 + 40 + 39 + 38 +
  contrast guard + print-qr scheme + print-qr +
  checklist B&W sim + pilot checklist print docs):
  **213 tests, 213 pass**.
- Board/ledger/README/CHANGELOG numbers nahi badle,
  kuch push nahi hua, koi commit nahi.

## Sim ki seema (honest)

- Namespace stack asal tree construction ka saral
  roop hai: adoption agency, table foster parenting,
  form/button scope aur active formatting element
  ka poora niyam nahi hai. Aisi uljhi hui nesting
  likho hi mat — guard kuch roopon mein sakht
  (fail-closed) ho sakta hai, chupchaap pass nahi.
- Noscript/template/foreign meta ab bhi ambiguous
  fail-closed hai kyunki browser alag-alag maante
  hain. Shadow DOM aur nested document
  (iframe/object/embed) guard naap nahi sakta,
  isliye woh hamesha fail-closed hain.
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
