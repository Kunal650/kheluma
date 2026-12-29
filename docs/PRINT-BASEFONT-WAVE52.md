# Print Basefont Aur — Wave 52 Task 324

> **Wave 53 sweep note:** neeche "board numbers nahi badle,
> kuch push nahi hua" integration se pehle ki haalat hai —
> Wave 52 integration ho gaya hai, current board
> `docs/BOARD.md` par hai. Guard PASS hone se print PASS nahi
> hota — ye sach barkaraar hai. Ye doc us samay ka record hai.
> Asal print ab bhi UNTESTED hai.

Wave 51 mein integration point ke andar
basefont/bgsound/isindex/frameset ka nakli shield
band hua tha (`docs/PRINT-ANNOTATION-WAVE51.md`).
Is task mein unhi tatvon ke aur roop jaanche gaye:
doosre integration/foreign sandarbh, band-na-hone
wale roop, attribute roop, nested combination, aur
doosre purane tatva (listing, plaintext, xmp,
noembed, noframes, rb/rtc) jo guard stack rok
sakte hain. Paanch chhed-parivaar mile; har ek
pehle synthetic case chala kar saabit kiya gaya
(purana guard PASS, jabki kagaz par safed
chhapta), phir `test/print-guard-core.mjs` mein
band kiya gaya.

**Sach board: users 0 · revenue ₹0 · cost ₹0 ·
pilot gate 0/10. Asal print abhi UNTESTED hai** —
ye CSS-level sim hai, kagaz par kuch chhapa nahi
hai. Guard PASS hone se print PASS nahi hota;
toner, kagaz, printer-PC ki Hindi font,
background-graphics setting aur ek-page fit asal
print par hi sach honge. Is fix se koi kamai ka
daava nahi hai.

## Chhed jo mile (purana guard PASS deta tha)

1. **Xmp raw-text hai par p band karta hai.**
   Desc/title/foreignObject, mtext/mi/mo/mn/ms aur
   annotation-xml (encoding `text/html`) ke andar
   `p>xmp` aaye to browser p band kar deta hai,
   isliye uske baad `</desc>`/`</mtext>` integration
   band karke wapas foreign jagah kar deta hai —
   wahan ka link shield nakli hai aur CDATA asal
   hai, uske peeche chhupa kaala shield bhi nakli
   hai. Purana guard raw-text skip mein stack nahi
   badalta tha, p khula reh jaata tha aur nakli
   shield asal maan kar PASS deta tha. Yahi roop
   SVG style ke andar bhi tha:
   `style>desc>p>xmp></desc>` ke baad CDATA ka
   safed rule adrishya tha (purana PASS) aur kaala
   rule nakli shield tha. Meta scan mein bhi
   integration band na hone se CDATA ke andar ka
   meta text ghoshna maan liya jaata tha; ab woh
   text hai, aur integration ke andar (band hone
   se pehle) CDATA bogus hai aur meta ghoshna hai.
   Fix teeno scanner (element, SVG style, meta)
   mein hai: HTML/integration jagah ka xmp pehle
   `applyImpliedCloses` se p band karta hai.
   Foreign xmp aam svg/math tatva hai — andar
   desc/mtext integration aur shield asal hi
   rehta hai.
2. **Li/dd/dt/search bhi p band karte hain.**
   `desc>p>li/dd/dt/search` ke baad p band hai,
   integration band hota hai aur foreign shield
   nakli hai. Purana guard p khula rakh kar
   `</desc>` rok deta tha. Search special tatva
   bhi hai (dialog/keygen ke saath special soochi
   mein joda gaya; dialog/search ke peeche
   `</desc>` ignore hai aur CDATA bogus shield
   asal hai — purana guard wahan jhootha fail
   deta tha).
3. **Rb/rtc/rp/rt implied end tag chalate hain.**
   Ruby scope mein ho to ye tatva current node
   dd/dt/li/optgroup/option/p/rb/rp/rt/rtc ko
   gira dete hain (rp/rt mein rtc nahi girta).
   `desc>ruby>p/li>rb` ke peeche p/li girta hai,
   integration band hota hai aur foreign shield
   nakli hai. Purana guard p/li khula rakh kar
   `</desc>` rok deta tha. Ruby na ho, span beech
   mein ho, ya ruby foreign/integration seema ke
   paar ho to kuch nahi girta — wahan shield asal
   hi hai.
4. **Caption/td seema ke paar ignore hain.**
   Caption/colgroup/tbody/td/tfoot/th/thead/tr
   sirf usi HTML sandarbh ke table mein bante
   hain. Table foreign/integration seema ke bahar
   ho (`table>svg>desc>td`,
   `table>caption>svg>desc>td`) to token in-body
   mein ignore hai, integration band hota hai aur
   foreign shield nakli hai. Purana guard table
   ancestor dekh kar unhe special tatva rakh kar
   `</desc>` rok deta tha. Desc ke andar ke table
   mein ye tatva bante hain, wahan shield asal hi
   hai; template ke andar bhi bante hain.
5. **Frame void/ignore hai, frame src nested
   document hai.** Frameset ke andar frame turant
   band hota hai, baaki jagah token ignore hai —
   stack mein kabhi nahi rehta. Purana guard
   frameset ancestor dekh kar use special tatva
   rakh kar `</desc>`/`</frameset>` rok deta tha.
   Frameset ke andar `frame src` doosra document
   chhaapta hai jiske rang guard dekh nahi sakta,
   isliye ab woh iframe/object/embed ki tarah
   fail-closed hai (noscript ke andar wala bhi).
   Plain/desc/foreign/template jagah ka frame src
   nested document nahi hai.

Saath mein p-scope seema theek ki gayi:
applet/marquee/object seema ke paar wala p
div/xmp/li se band nahi hota (purana guard
marquee/applet ke andar ke div se bahar wala p
gira kar jhootha fail deta tha).

Pin kiye gaye roop (chhed nahi the, ab test mein
bandhe hain): basefont/bgsound/isindex/frameset
ke self-closing, slash-attribute
(`<basefont/color="#fff">`), uppercase, nested,
end-tag, aur p/ruby-p/select/table/template ke
andar ke roop Wave 51 jaise hi hain — integration
band hota hai ya andar ka shield asal hai, jaisa
sandarbh hai. Basefont `color` attribute aadhunik
browser mein inert hai (tatva `display:none` hai,
koi presentational hint nahi), jabki `font color`
asal safed hai. Listing raw-text nahi hai (andar
ka style asal hai) aur p band karta hai;
plaintext ke baad sab text hai par foreign/mglyph
plaintext aam tatva hai (andar mtext/desc shield
asal hai); noembed/noframes/iframe/textarea/title
raw-text/RCDATA hain par p band nahi karte;
mglyph aur cross-nested svg/math ke andar purane
tatva foreign hi hain.

## Asal page par leak

Koi nahi mila. Saari asal pages par naya guard
chalaya gaya — unresolved/missing/external 0,
print ullanghan 0, inline ullanghan 0. Asal pages
mein xmp/rb/rtc/frameset/frame ya integration
point ke andar aisa kuch hai hi nahi (svg sirf QR
wala hai). Isliye kisi page ka screen ya print
CSS nahi badla — screen roop untouched. Badlaav
sirf guard core, nayi test file aur ye doc hai.

## Mutation proof

- `test/print-basefont-wave52.test.mjs` ka
  mutation test saaf synthetic page mein chhah
  tarah ke leak (desc p xmp CDATA nakli shield,
  desc p li nakli shield, desc ruby p rb nakli
  shield, table desc td nakli shield, style desc
  p xmp CDATA safed rule, frameset frame src
  nested document) daal kar guard fail, restore
  par pass saabit karta hai.
- Asal page par bhi asthaayi leak daal kar
  jaancha gaya: `poster.html` mein
  `.x-mut52{color:#fff}` ke saath desc p xmp CDATA
  nakli shield, `.y-mut52{color:#fff}` ke saath
  desc ruby p rb CDATA nakli shield, aur
  `.z-mut52` print shield ke saath style desc p
  xmp CDATA safed rule daala — print guard fail
  hua (3 ullanghan pakde gaye); file asal haalat
  mein restore ki (sha256 hash `06dad051…` mila
  kar jaancha) — guard phir pass, 0 ullanghan.

## Test count

- `node --test test/print-basefont-wave52.test.mjs`:
  **6 tests, 6 pass**.
- Saare print sambandhit test ek saath (Wave 52 +
  51 + 50 + 49 + 48 + 47 + 46 + 45 + 44 + 43 + 42
  + 41 + 40 + 39 + 38 + contrast guard + print-qr
  scheme + print-qr + checklist B&W sim + pilot
  checklist print docs): **252 tests, 252 pass**.
- Board/ledger/README/CHANGELOG numbers nahi
  badle, kuch push nahi hua, koi commit nahi.

## Sim ki seema (honest)

- Namespace stack asal tree construction ka saral
  roop hai: adoption agency (formatting tatva ke
  end tag), table foster parenting aur table
  insertion mode ka poora niyam (caption/colgroup
  clearing), frameset document ka poora niyam,
  active formatting element aur form pointer ka
  poora niyam nahi hai. Saadi HTML jagah mein
  frameset token pehle jaisa ginna jaata hai; sirf
  foreign/integration ke neeche woh ignore hai.
  Select ka purana in-select model hai; naye
  customizable-select vyavhaar guard mein nahi
  hai. Aisi uljhi hui nesting likho hi mat —
  guard kuch roopon mein sakht (fail-closed) ho
  sakta hai, chupchaap pass nahi.
- Noscript/template/foreign meta ab bhi ambiguous
  fail-closed hai kyunki browser alag-alag maante
  hain. Shadow DOM aur nested document
  (iframe/object/embed/frame) guard naap nahi
  sakta, isliye woh hamesha fail-closed hain;
  foreign iframe/object/frame (svg/math ke andar)
  nested document nahi maana jaata.
- Selector exact milaan par hai (Wave 37 se):
  zyada specific print override kam specific
  screen rang ko dhakta ho to bhi guard fail
  karega.
- Emoji, canvas bitmap, JS se bane inline style
  aur shadow DOM ke adopted stylesheet guard ke
  bahar hain.
- Asal print UNTESTED hai: pehla asal print pilot
  se pehle kisi asal printer par karke dekhna hai
  (B&W, background graphics band karke bhi ek
  copy). Users 0, revenue ₹0, pilot gate 0/10.
