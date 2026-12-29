# Print Annotation Aur — Wave 51 Task 319

> **Wave 53 sweep note:** basefont parivaar ke aur roop Wave 52
> Task 324 mein aage band hue (`docs/PRINT-BASEFONT-WAVE52.md`):
> xmp/li/dd/dt/search ka p band karna, rb/rtc implied end tag,
> caption/td seema, frame void — paanch chhed-parivaar synthetic
> saabit karke band hue. Neeche ki sim seemaein ab bhi waisi
> hain. Ye doc us samay ka record hai. Asal print ab bhi
> UNTESTED hai.

Wave 50 mein annotation-xml breakout pop, nested
style aur style ke andar noscript band hue the
(`docs/PRINT-CROSS-NESTED-WAVE50.md`). Is task mein
annotation/foreign-content ke aur kinare synthetic
case se jaanche gaye: annotation-xml encoding ke
roop, math/svg integration point, foreignObject,
desc/title ke andar style aur mtext/mi ke andar
HTML. Ek chhed mila; woh pehle synthetic case chala
kar saabit kiya gaya (purana guard PASS, jabki kagaz
par safed chhapta), phir `test/print-guard-core.mjs`
mein band kiya gaya.

**Sach board: users 0 · revenue ₹0 · cost ₹0 · pilot
gate 0/10. Asal print abhi UNTESTED hai** — ye
CSS-level sim hai, kagaz par kuch chhapa nahi hai.
Guard PASS hone se print PASS nahi hota; toner,
kagaz, printer-PC ki Hindi font, background-graphics
setting aur ek-page fit asal print par hi sach honge.
Is fix se koi kamai ka daava nahi hai.

## Chhed jo mila (purana guard PASS deta tha)

**Integration point ke andar basefont/bgsound/
isindex/frameset end tag nahi rokta.** SVG
desc/title/foreignObject, MathML mi/mo/mn/ms/mtext
aur annotation-xml (encoding `text/html`) ke andar
HTML niyam lagta hai: basefont/bgsound turant band
hone wale tatva hain, isindex tatva banta hi nahi
(browser uski jagah form/label/input banata hai aur
form band karke laut-ta hai) aur frameset token
ignore hai (svg/math ancestor frameset-ok pehle hi
band kar chuka hai). Purana guard in chaaron ko
special tatva stack mein rakh deta tha, isliye
`</desc>`/`</mtext>`/`</foreignObject>`/`</title>`/
`</annotation-xml>` unke peeche ignore ho jaata tha
aur integration khula reh jaata tha. Isse uske baad
wala foreign link shield asal maan liya jaata tha,
aur CDATA bogus comment maan kar uske peeche chhupa
kaala shield bhi asal maan liya jaata tha — jabki
asal mein integration band hokar wapas foreign jagah
hai, CDATA asal hai aur shield chhupa hai, kagaz par
safed chhapta. Yahi roop SVG style ke andar bhi tha:
`style>desc>basefont></desc>` ke baad CDATA ka safed
rule adrishya tha (purana PASS) aur kaala rule nakli
shield tha. Meta scan mein bhi integration band na
hone se CDATA ke andar ka meta text ghoshna maan
liya jaata tha; ab woh text hai, aur integration ke
andar (band hone se pehle) CDATA bogus hai aur meta
ghoshna hai. Fix `pushStackEntry` mein hai, isliye
element scan, SVG style parse aur meta scan teeno
par ek saath lagta hai: basefont/bgsound HTML jagah
mein void-like hain, isindex stack mein jaata hi
nahi, aur foreign/integration ke neeche frameset
ignore hai. Foreign jagah mein yehi naam aam
svg/math tatva hain (`svg>basefont>desc` link asal,
`math>isindex>mtext` link asal, annotation ke andar
token ke neeche style MathML nakli par mtext shield
asal) — wahan kuch nahi badla. Saadi HTML jagah mein
frameset pehle jaisa hai, aur div/form jaisa asal
special tatva `</desc>` pehle ki tarah rokta hai.

Pin kiye gaye roop (chhed nahi the, ab test mein
bandhe hain): encoding ke roop — `TEXT/HTML` aur
`APPLICATION/XHTML+XML` asal hain, trailing-space,
tab-entity, `text/html;charset=utf-8`,
`xlink:encoding`, duplicate mein bogus pehle aur
khaali encoding nakli hain, unquoted
`encoding=text/html/` integration nahi hai par
annotation khula rehta hai (div breakout ke baad
CDATA asal, shield nakli), `math>svg` ke andar
annotation-xml encoding asal hai, aur mtext/desc/
foreignObject ke andar annotation-xml HTML tatva hai
(encoding bina bhi link asal). Desc/title/mtext ke
andar style — svg title ke andar style asal hai par
desc/mtext/foreignObject ke andar title RCDATA hai
(style text hai, shield nakli), svg
textarea/xmp/iframe/noframes ke andar style asal hai
par desc ke andar xmp/iframe/noframes/noembed
raw-text hai, math script/style ke andar mtext style
asal hai, svg mtext style SVG stylesheet hai par
math desc/foreignObject style MathML hai, select/
noscript/template ke andar ka shield
nakli/leak-only/inert hai, shadowrootmode template
desc ke andar fail-closed hai par svg template ke
andar desc style asal hai, desc/mtext/annotation-div
ke andar base href asal hai (sub/ wali safed sheet
leak hai) par svg base ignore hai, aur plaintext/
span-end-tag/font-body-table/mglyph ke kinare pehle
jaise hi hain.

## Asal page par leak

Koi nahi mila. Saari asal pages par naya guard
chalaya gaya — unresolved/missing/external 0, print
ullanghan 0, inline ullanghan 0. Asal pages mein
basefont/bgsound/isindex/frameset, annotation-xml ya
integration point ke andar aisa kuch hai hi nahi
(svg sirf QR wala hai). Isliye kisi page ka screen ya
print CSS nahi badla — screen roop untouched.
Badlaav sirf guard core, nayi test file aur ye doc
hai.

## Mutation proof

- `test/print-annotation-wave51.test.mjs` ka mutation
  test saaf synthetic page mein paanch tarah ke leak
  (desc basefont CDATA nakli shield, mtext isindex
  CDATA nakli shield, annotation-html frameset link
  nakli shield, style desc bgsound CDATA safed rule,
  foreignObject basefont link nakli shield) daal kar
  guard fail, restore par pass saabit karta hai.
- Asal page par bhi asthaayi leak daal kar jaancha
  gaya: `poster.html` mein `.x-mut51{color:#fff}` ke
  saath desc basefont CDATA nakli shield,
  `.y-mut51{color:#fff}` ke saath mtext isindex CDATA
  nakli shield, aur `.z-mut51{color:#fff}` ke saath
  style desc frameset CDATA safed rule daala — print
  guard fail hua (3 ullanghan pakde gaye); file asal
  haalat mein restore ki (sha256 hash `06dad051…`
  mila kar jaancha) — guard phir pass, 0 ullanghan.

## Test count

- `node --test test/print-annotation-wave51.test.mjs`:
  **6 tests, 6 pass**.
- Saare print sambandhit test ek saath (Wave 51 + 50
  + 49 + 48 + 47 + 46 + 45 + 44 + 43 + 42 + 41 + 40 +
  39 + 38 + contrast guard + print-qr scheme +
  print-qr + checklist B&W sim + pilot checklist
  print docs): **246 tests, 246 pass**.
- Board/ledger/README/CHANGELOG numbers nahi badle,
  kuch push nahi hua, koi commit nahi.

## Sim ki seema (honest)

- Namespace stack asal tree construction ka saral
  roop hai: adoption agency (formatting tatva ke
  end tag), table foster parenting, frameset,
  active formatting element aur form pointer ka
  poora niyam nahi hai. Saadi HTML jagah mein
  frameset token pehle jaisa ginna jaata hai; sirf
  foreign/integration ke neeche woh ignore hai,
  kyunki wahan svg/math ancestor use pakka ignore
  karata hai. Aisi uljhi hui nesting likho hi mat —
  guard kuch roopon mein sakht (fail-closed) ho
  sakta hai, chupchaap pass nahi.
- Noscript/template/foreign meta ab bhi ambiguous
  fail-closed hai kyunki browser alag-alag maante
  hain. Shadow DOM aur nested document
  (iframe/object/embed) guard naap nahi sakta,
  isliye woh hamesha fail-closed hain; foreign
  iframe/object (svg/math ke andar) nested document
  nahi maana jaata.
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
