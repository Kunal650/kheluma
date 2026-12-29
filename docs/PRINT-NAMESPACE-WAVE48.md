# Print Namespace Aur — Wave 48 Task 304

Wave 47 mein namespace poore element stack se tay
hua tha (`docs/PRINT-CDATA-WAVE47.md`). Is task
mein namespace ke aur kinare synthetic case se
jaanche gaye: MathML integration point,
annotation-xml encoding, foreignObject ke andar
HTML, desc/title ke andar style, svg ke andar
script/style breakout, nested svg/math, galat band
tag se stack bigadna, aur self-closing foreign
tatva. Har chhed pehle synthetic case chala kar
saabit kiya gaya (purana guard PASS, jabki kagaz
par safed chhapta), phir
`test/print-guard-core.mjs` mein band kiya gaya.

**Sach board: users 0 · revenue ₹0 · cost ₹0 · pilot
gate 0/10. Asal print abhi UNTESTED hai** — ye
CSS-level sim hai, kagaz par kuch chhapa nahi hai.
Guard PASS hone se print PASS nahi hota; toner,
kagaz, printer-PC ki Hindi font, background-graphics
setting aur ek-page fit asal print par hi sach honge.
Is fix se koi kamai ka daava nahi hai.

## Chhed jo mile (purana guard sab par PASS deta tha)

1. **mglyph/malignmark MathML tatva hain.**
   MathML text integration point (mi/mo/mn/ms/
   mtext) ke andar `<mglyph>`/`<malignmark>` HTML
   nahi, MathML hain — unke andar CDATA asal hai
   aur link/style nakli shield hai. Purana guard
   unhe HTML maan kar CDATA ko bogus comment aur
   link ko asal shield maan leta tha; template ke
   andar mglyph CDATA ke peeche chhupa shield bhi
   asal maan leta tha, aur mglyph ke andar
   desc/title ke CDATA wala shield bhi. Pin:
   self-closing mglyph khaali hai (CDATA bogus,
   shield asal), annotation-xml/desc ke andar
   mglyph HTML hai, breakout p sirf mglyph
   giraata hai, mglyph ka safed MathML style leak
   nahi hai, SVG style mein mglyph CDATA ka kaala
   rule asal shield hai, mglyph ke andar mtext
   phir integration hai (safed style leak hai).
2. **Foreign end tag integration ke peeche bhi
   band karta hai.** `svg>g>desc` mein `</g>`,
   `svg>math>mtext` mein `</math>`,
   `math>svg>desc` mein `</svg>` ke baad wapas
   foreign jagah hai — CDATA asal hai, shield
   chhupa hai. Yahi roop a, template, noscript,
   select, td, button, math style/script,
   annotation-xml, mi, foreignObject, title,
   mtext ke andar nested svg/desc, aur svg ke
   andar ke `<html>` ke `</html>` par bhi tha.
   Purana guard special naam dekh kar end tag
   ignore karke CDATA bogus comment maan kar
   nakli shield PASS deta tha. Pin: beech mein
   HTML tatva ho (`desc>div` mein `</svg>`,
   `desc>span` ke peeche `</g>`) to end tag
   ignore hai, CDATA bogus hai, shield asal hai.
   Isi niyam se SVG style ke andar desc/title/
   foreignObject/mtext/annotation-xml aur foreign
   select/template/object ke peeche `</style>`
   asal ant hai — uske baad wala kaala text CSS
   nahi hai, nakli shield tha (special category
   ab namespace se hai: SVG select/style/template
   special nahi hai). Wave 47 ka ek case isiliye
   sudhaara gaya: sirf desc ke peeche `</style>`
   ke baad wala safed text leak nahi hai (style
   band ho gaya), par kaala text shield bhi nahi
   hai; desc ke andar HTML tatva (div/span) ke
   peeche `</style>` ab bhi ignore hai aur safed
   text asal leak hai.
3. **Template/noscript seema stack bigaadti thi.**
   Template ke andar ka `</desc>`/`</div>` bahar
   ka tatva band kar deta tha; snapshot restore
   par stack mein khaali jagah reh jaati thi aur
   guard crash karta tha. Template ke andar ka
   div bahar ka p bhi implied-band kar deta tha,
   aur meta scan mein noscript ke andar ka
   `</desc>` desc gira kar meta ko CDATA ke andar
   chhupa deta tha (café jaal). Ab end tag,
   breakout aur implied band template/noscript
   seema (floor) ke paar nahi jaate.
4. **Integration ke andar ignore token tatva
   bante the.** desc/mtext ke andar body, head,
   html, caption, colgroup, tbody, td, tfoot, th,
   thead, tr, frame token asal mein tatva bante
   hi nahi (table/frameset ke bina) — purana
   guard unhe stack mein rakh kar `</desc>`/
   `</mtext>` hamesha rok deta tha, CDATA bogus
   maan kar nakli shield PASS deta tha. Doosra
   form bhi ignore hai, `</h2>` khule h1 ko band
   karta hai, aur `</form>` sirf form hataata
   hai (andar ka div khula rehta hai — purana
   guard div bhi gira deta tha). Pin: table ke
   andar tr/td tatva bante hain, shield asal hai.
5. **SVG style ke andar nested breakout aur
   select token.** Integration ke neeche nested
   foreign se breakout (`style>desc>svg>p`,
   `style>mtext>mglyph>p`, nested svg style ke
   andar p) style band nahi karta — kaala text
   asal shield hai, purana guard style wahi band
   maan kar fail karta tha. Ulta, select ke andar
   svg token ignore hai: `style>desc>select>svg`
   mein CDATA bogus comment hai, kaala rule nakli
   shield tha; input/textarea select band karta
   hai, uske baad wala link asal shield hai.
   Style ke andar ka embed/iframe/object aur
   shadowrootmode template ab nested document ke
   roop mein fail-closed hai.
6. **svg/math ka apna color attribute adrishya
   tha.** `<svg color="#fff">` ka safed rang
   purana guard dekh hi nahi paata tha kyunki
   tatva parent ke namespace se ginna jaata tha;
   math, desc ke andar nested svg aur mglyph ke
   color par bhi wahi tha.
7. **Meta scan mein wahi namespace.** mglyph aur
   foreign end tag ke baad CDATA asal hai, uske
   andar ka meta text hai (purana guard bogus
   comment maan kar ambiguous fail deta tha);
   foreign select scope seema nahi hai — `</div>`
   band hone ke baad CDATA bogus hai aur meta
   ghoshna hai, purana guard use CDATA ke andar
   chhupa kar café jaal PASS de deta tha.

Pin kiye gaye roop (chhed nahi the, ab test mein
bandhe hain): annotation-xml encoding ke case
(TEXT/HTML asal, space/charset wala nakli),
foreignObject/desc HTML jagah mein aam tatva,
title mtext/desc ke andar RCDATA (shield text
hai), nested svg/math ke integration roop,
self-closing foreign tatva (desc/mtext/
annotation-xml khaali, `<svg / >` aur
`<svg a=b/>` self-closing nahi, `<svg //>`
self-closing hai, HTML div ka slash ignore hai),
svg script ke andar shield text, font color
breakout aur bina-attribute font foreign.

## Asal page par leak

Koi nahi mila. Saari asal pages par naya guard
chalaya gaya — unresolved/missing/external 0, print
ullanghan 0, inline ullanghan 0. Asal pages mein
mglyph/integration/nested foreign jaisa kuch hai
hi nahi (svg sirf QR wala hai). Isliye kisi page
ka screen ya print CSS nahi badla — screen roop
untouched. Badlaav sirf guard core, Wave 47 ke ek
case ka sudhaar, nayi test file aur ye doc hai.

## Mutation proof

- `test/print-namespace-wave48.test.mjs` ka
  mutation test saaf synthetic page mein paanch
  tarah ke namespace leak (mglyph CDATA nakli
  shield, foreign end tag ke baad nakli shield,
  SVG style select ke peeche `</style>` ke baad
  kaala text, desc>body ke baad nakli shield,
  svg color safed) daal kar guard fail, restore
  par pass saabit karta hai.
- Asal page par bhi asthaayi leak daal kar jaancha
  gaya: `poster.html` mein `.x-mut48{color:#fff}`
  ke saath mglyph CDATA nakli shield aur
  `.y-mut48{color:#fff}` ke saath foreign end tag
  (`svg>g>desc` mein `</g>`) ke baad CDATA nakli
  shield daala — print guard fail hua (2 ullanghan
  pakde gaye); file asal haalat mein restore ki
  (sha256 hash `06dad051…` mila kar jaancha) —
  guard phir pass, 0 ullanghan.

## Test count

- `node --test test/print-namespace-wave48.test.mjs`:
  **11 tests, 11 pass**.
- Saare print sambandhit test ek saath (Wave 48 +
  47 + 46 + 45 + 44 + 43 + 42 + 41 + 40 + 39 + 38 +
  contrast guard + print-qr scheme + print-qr +
  checklist B&W sim + pilot checklist print docs):
  **224 tests, 224 pass**.
- Board/ledger/README/CHANGELOG numbers nahi badle,
  kuch push nahi hua, koi commit nahi.

## Sim ki seema (honest)

- Namespace stack asal tree construction ka saral
  roop hai: adoption agency (formatting tatva ke
  end tag), table foster parenting, frameset,
  active formatting element aur form pointer ka
  poora niyam nahi hai. Aisi uljhi hui nesting
  likho hi mat — guard kuch roopon mein sakht
  (fail-closed) ho sakta hai, chupchaap pass nahi.
- Noscript/template/foreign meta ab bhi ambiguous
  fail-closed hai kyunki browser alag-alag maante
  hain. Shadow DOM aur nested document
  (iframe/object/embed) guard naap nahi sakta,
  isliye woh hamesha fail-closed hain; foreign
  iframe/object (svg/math ke andar) nested
  document nahi maana jaata.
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
