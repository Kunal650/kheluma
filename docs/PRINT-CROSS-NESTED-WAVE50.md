# Print Cross-Nested Aur — Wave 50 Task 314

Wave 49 mein cross-nested svg/math parent ka
namespace lene laga tha
(`docs/PRINT-NAMESPACE-WAVE49.md`). Is task mein
aur cross-nested kinare synthetic case se jaanche
gaye: math ke andar svg ke andar math,
foreignObject, annotation-xml, template ke andar
svg, noscript ke andar foreign, integration point
ke andar style, mglyph/malignmark aur gehre
nesting (kul 165 + 43 synthetic case). Teen chhed
mile; har roop pehle synthetic case chala kar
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

1. **Breakout pop MathML annotation-xml par rukta
   hai.** Encoding na ho tab bhi
   `math>annotation-xml` ke andar div/font/table/p
   jaisa breakout tatva usi annotation-xml ke
   andar HTML banta hai, aur uske band hone ke
   baad wapas foreign jagah hai — CDATA asal hai,
   uske peeche chhupa shield aur wahan ka link/
   style shield nakli hai. Purana guard breakout
   par annotation-xml samet saare foreign tatva
   gira deta tha, isliye
   `math>annotation-xml>div` ke baad wala CDATA
   bogus comment maan kar chhupa shield asal maan
   leta tha. Yahi roop foo ke neeche breakout,
   `math>svg>annotation-xml`, mglyph/malignmark ke
   andar annotation-xml, template ke andar
   annotation-xml (CDATA ke andar ka `</template>`
   band nahi karta), SVG style ke andar
   `desc>math>annotation-xml` CDATA ka safed rule
   (adrishya tha; kaala rule asal shield hai) aur
   meta scan ke café jaal (cross CDATA ke andar ka
   meta text hai) par bhi tha. Breakout tatva khud
   HTML hai: div ke andar ka shield asal hai, div
   ka `color` presentation attribute nahi hai,
   inline safed leak hai, aur annotation-xml ke
   andar ka embed nested document fail-closed hai.
   Pin: annotation-xml encoding `text/html` ho ya
   woh SVG tatva ho (`svg>math>annotation-xml`) to
   breakout ke baad CDATA bogus hai aur shield
   asal hai; div ke peeche `</annotation-xml>`
   ignore hai.
2. **SVG style ke andar ka nested style khud bhi
   stylesheet hai.** Uska media outer style se
   alag ho sakta hai: outer `media="screen"` style
   ke andar desc/foreignObject/g ka
   `media="print"` safed rule kagaz par lagta hai.
   Purana guard sirf descendant text outer media
   se gin-ta tha, isliye woh safed leak adrishya
   tha; ulta nested print kaala shield bhi nahi
   ginna jaata tha. Ab outer text aur nested
   tatva dono document order mein ginne jaate hain
   (triple nesting, self-closing HTML style ka raw
   text, nested style ke andar breakout aur
   MathML style ke andar mtext style samet). Pin:
   nested `type="text/plain"` stylesheet nahi hai,
   template/select ke andar ka nested shield
   inert/ignore hai, MathML nested style shield
   nahi hai, self-closing nested SVG style khaali
   hai.
3. **Style ke andar noscript ka text kaccha markup
   samet hai.** SVG style ke andar integration
   noscript mein scripting chalu ho to andar ke
   `<style>` tag samet kaala rule outer CSS mein
   galat rule hai, shield nahi hai; scripting band
   ho to andar ka style leak-only jaancha jaata
   hai, shield kabhi nahi banta. Purana guard tag
   hata kar kaale rule ko outer print style ka
   shield maan leta tha. Saada text rule dono
   mahaul mein descendant text hai — kaala shield
   rehta hai, safed leak rehta hai.

Pin kiye gaye roop (chhed nahi the, ab test mein
bandhe hain): triple aur chaar-gehra cross parent
namespace hi rakhta hai (`math>svg>math>mtext`
link asal, desc nakli; `svg>math>svg>desc` asal,
mtext nakli; style/CDATA bhi wahi), foreignObject
ke andar math/svg apne namespace ke hain aur uske
andar template/select/noscript/title/textarea/
iframe ka aam niyam hai, template ke andar
svg/math inert hai par foreign template ke andar
integration template inert hai, noscript ke andar
foreign leak-only hai par foreign noscript aam
tatva hai (`svg>math>noscript>desc` link asal,
mtext nakli), mglyph/malignmark ke andar
mtext/annotation-html integration asal hai aur
desc/svg-desc nakli hai, aur meta scan mein
triple-cross CDATA ka meta namespace se hai.

## Asal page par leak

Koi nahi mila. Saari asal pages par naya guard
chalaya gaya — unresolved/missing/external 0, print
ullanghan 0, inline ullanghan 0. Asal pages mein
cross-nested svg/math, annotation-xml ya nested
style jaisa kuch hai hi nahi (svg sirf QR wala
hai). Isliye kisi page ka screen ya print CSS
nahi badla — screen roop untouched. Badlaav sirf
guard core, nayi test file aur ye doc hai.

## Mutation proof

- `test/print-cross-nested-wave50.test.mjs` ka
  mutation test saaf synthetic page mein paanch
  tarah ke cross-nested leak (annotation-xml
  breakout CDATA nakli shield, nested print safed
  style, noscript tag samet nakli shield, style ke
  andar annotation CDATA safed rule, mglyph ke
  andar annotation CDATA nakli shield) daal kar
  guard fail, restore par pass saabit karta hai.
- Asal page par bhi asthaayi leak daal kar jaancha
  gaya: `poster.html` mein `.x-mut50{color:#fff}`
  ke saath annotation-xml breakout CDATA nakli
  shield, `.y-mut50` print kaale shield ke baad
  nested print safed style, aur
  `.z-mut50{color:#fff}` ke saath style ke andar
  noscript tag samet nakli shield daala — print
  guard fail hua (3 ullanghan pakde gaye); file
  asal haalat mein restore ki (sha256 hash
  `06dad051…` mila kar jaancha) — guard phir pass,
  0 ullanghan.

## Test count

- `node --test test/print-cross-nested-wave50.test.mjs`:
  **8 tests, 8 pass**.
- Saare print sambandhit test ek saath (Wave 50 +
  49 + 48 + 47 + 46 + 45 + 44 + 43 + 42 + 41 + 40 +
  39 + 38 + contrast guard + print-qr scheme +
  print-qr + checklist B&W sim + pilot checklist
  print docs): **240 tests, 240 pass**.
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
