# Print Namespace Aur — Wave 49 Task 309

> **Wave 51 sweep note:** neeche namespace-stack model ke
> cross-nested kinare Wave 50 Task 314 mein aage band hue
> (`docs/PRINT-CROSS-NESTED-WAVE50.md`) — annotation-xml,
> nested print style aur noscript-template nakli shield ab
> guard pakadta hai. Sim ki seema (adoption agency, foster
> parenting, shadow DOM fail-closed) ab bhi waisi hai. Ye doc
> us samay ka record hai. Asal print ab bhi UNTESTED hai.

Wave 48 mein namespace poore element stack se tay
hua tha (`docs/PRINT-NAMESPACE-WAVE48.md`). Is task
mein bacha hua namespace chhed synthetic case se
saabit karke band kiya gaya: foreign tatva ke
andar `<math>`/`<svg>` token apna namespace nahi
laata, parent ka namespace leta hai. Har roop
pehle synthetic case chala kar saabit kiya gaya
(purana guard PASS, jabki kagaz par safed
chhapta), phir `test/print-guard-core.mjs` mein
band kiya gaya.

**Sach board: users 0 · revenue ₹0 · cost ₹0 · pilot
gate 0/10. Asal print abhi UNTESTED hai** — ye
CSS-level sim hai, kagaz par kuch chhapa nahi hai.
Guard PASS hone se print PASS nahi hota; toner,
kagaz, printer-PC ki Hindi font, background-graphics
setting aur ek-page fit asal print par hi sach honge.
Is fix se koi kamai ka daava nahi hai.

## Chhed jo mila (purana guard sab par PASS deta tha)

**Cross-nested svg/math parent ka namespace leta
hai.** Purana guard `<svg>`/`<math>` token dekh kar
tatva ko usi naam ka namespace de deta tha, chahe
woh kisi foreign tatva ke andar ho. Asal browser
mein:

- `svg>math` SVG tatva hai. Uske andar
  mi/mo/mn/ms/mtext aur annotation-xml (encoding
  `text/html` ho tab bhi) integration point nahi
  hain — wahan link nakli shield hai aur CDATA
  asal hai, uske peeche chhupa shield bhi nakli
  hai. Uske andar ka style SVG style hai: safed
  style asal leak hai (purana guard use MathML
  style maan kar dekh hi nahi paata tha), kaala
  style asal shield hai.
- `math>svg` MathML tatva hai. Uske andar
  desc/title/foreignObject integration point nahi
  hain — wahan link nakli shield hai aur CDATA
  asal hai. Uske andar ka style MathML style hai:
  kaala shield nakli hai, safed style leak nahi
  hai.
- Yahi roop dohre cross (`svg>svg>math>mtext`,
  `math>math>svg>desc`), mglyph ke andar
  `svg>desc` (mglyph MathML hai, svg MathML tatva
  hai), foreign select/template/noscript ke andar
  ke style, script/self-closing script, template
  ke andar CDATA ke peeche chhupa `</template>`
  aur shield, SVG style ke andar `math>mtext`
  CDATA ka safed rule (adrishya tha) aur
  annotation-xml ke andar ka link, aur meta scan
  mein cross CDATA ke andar ka meta (purana guard
  use bogus comment ke peeche ghoshna maan kar
  ambiguous fail deta tha) par bhi tha.

Pin kiye gaye roop (chhed nahi the, ab test mein
bandhe hain): HTML/integration jagah mein svg/math
apne namespace ke hain (`desc>math>mtext` link
asal, `mtext>svg>desc` link asal); MathML
annotation-xml ke andar `<svg>` hamesha SVG hai,
encoding bogus ho ya `text/html`
(`annotation-xml>svg>desc` link asal); cross tatva
ke andar parent namespace ka integration asal hai
(`svg>math>desc/title/foreignObject` link asal,
`math>svg>mi/mtext/annotation-xml` link asal);
breakout cross foreign se bahar nikaalta hai aur
andar ka shield asal hai; self-closing cross
integration khaali hai; cross tatva ka apna
`color` presentation attribute jaancha jaata hai.

Wave 47 ka ek aur Wave 48 ke teen case isi galat
dhaarana par the, woh sudhaare gaye: SVG style ke
andar `math>mtext` CDATA asal hai (kaala rule asal
shield hai, nakli nahi), style ke andar
`math>mtext>mglyph>p` breakout style band kar deta
hai (kaala text CSS nahi hai), `math>svg>desc`
style MathML hai (safed leak nahi hai), aur
`math>style>svg>style` shield nakli hai. Sudhaare
gaye case asal integration roop
(`desc>math>mtext`, `math>svg>mi`,
`math>mtext>svg>style`) se badle gaye hain.

## Asal page par leak

Koi nahi mila. Saari asal pages par naya guard
chalaya gaya — unresolved/missing/external 0, print
ullanghan 0, inline ullanghan 0. Asal pages mein
cross-nested svg/math jaisa kuch hai hi nahi (svg
sirf QR wala hai). Isliye kisi page ka screen ya
print CSS nahi badla — screen roop untouched.
Badlaav sirf guard core, Wave 47/48 ke chaar case
ka sudhaar, nayi test file aur ye doc hai.

## Mutation proof

- `test/print-namespace-more.test.mjs` ka mutation
  test saaf synthetic page mein paanch tarah ke
  cross-namespace leak (`svg>math>mtext` link
  shield, `math>svg>desc` CDATA shield,
  `math>svg` style shield, `svg>math` style safed
  leak, template ke andar cross CDATA shield)
  daal kar guard fail, restore par pass saabit
  karta hai.
- Asal page par bhi asthaayi leak daal kar jaancha
  gaya: `poster.html` mein `.x-mut49{color:#fff}`
  ke saath `svg>math>mtext` CDATA nakli shield aur
  `.y-mut49{color:#fff}` ke saath `math>svg>desc`
  CDATA nakli shield daala — print guard fail hua
  (2 ullanghan pakde gaye); file asal haalat mein
  restore ki (sha256 hash `06dad051…` mila kar
  jaancha) — guard phir pass, 0 ullanghan.

## Test count

- `node --test test/print-namespace-more.test.mjs`:
  **8 tests, 8 pass**.
- Saare print sambandhit test ek saath (Wave 49 +
  48 + 47 + 46 + 45 + 44 + 43 + 42 + 41 + 40 + 39 +
  38 + contrast guard + print-qr scheme + print-qr +
  checklist B&W sim + pilot checklist print docs):
  **232 tests, 232 pass**.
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
