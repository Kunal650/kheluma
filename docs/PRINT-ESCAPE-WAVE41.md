# Print Escape Kinare Aur — Wave 41 Task 268

> **Wave 43 sweep note:** neeche wala encoding guard poora nahi
> tha — meta charset regex se padha jaata tha, utf-16 alias
> label, anjaan `@charset` fallback aur `@charset` kram ke
> chhed Wave 42 Task 273 mein band hue
> (`docs/PRINT-ENCODING-WAVE42.md`). Ye doc us samay ka record
> hai, current seema nahi; asal print ab bhi UNTESTED hai.

Wave 37 ka print guard (`docs/PRINT-GUARD-CSS-WAVE37.md`),
Wave 38 ka cascade model (`docs/PRINT-CASCADE-WAVE38.md`),
Wave 39 ka `@layer` kaam (`docs/PRINT-LAYER-WAVE39.md`) aur
Wave 40 ka escaped kaam (`docs/PRINT-ESCAPED-WAVE40.md`)
value/selector/layer/media naam ke escape decode karta
tha. Is task mein aur CSS escape/encoding kinare synthetic
case se jaanche gaye: punctuation/ank escape, escaped
media feature, media attribute, HTML entity, bad-string
aur comment kinare, CSS-whitespace-na-hone wale akshar,
raw-text tatva ke andar nakli shield, BOM/UTF-16/
`@charset`/meta-charset encoding, aur unicode-range.

**Sach board: users 0 · revenue ₹0 · cost ₹0 · pilot gate
0/10. Asal print abhi UNTESTED hai** — ye CSS-level sim
hai, kagaz par kuch chhapa nahi hai. Guard PASS hone se
print PASS nahi hota; toner, kagaz, printer-PC ki Hindi
font, background-graphics setting aur ek-page fit asal
print par hi sach honge. Is fix se koi kamai ka daava
nahi hai.

## Chhed jo mile (purana guard sab par PASS deta tha)

Har chhed pehle synthetic case chala kar saabit kiya gaya
(purana guard PASS, jabki kagaz par safed/adrishya
chhapta), phir `test/print-guard-core.mjs` mein band
kiya gaya:

1. **Punctuation escape nakli shield.** Punctuation ka
   escape ident akshar hai, structural nahi:
   `color:#000 \!important` important nahi hai,
   `color:\#000` hash rang nahi hai,
   `color:rgb\(0,0,0)` function nahi hai,
   `rgb(0\,0\,0)` aur `opacity:100\%` galat hain —
   browser poori declaration phenk deta hai, purana
   guard decode karke use asal kaala shield maan leta
   tha aur safed `!important` chhapta tha. Ank escape
   bhi token ki shuruaat mein ident hai, number nahi:
   `opacity:\31`, `rgb(\30,0,0)`. Ab aisi declaration
   fail-closed ullanghan hai aur shield kabhi nahi
   banti — rang, opacity, display, clip,
   `print-color-adjust`, var paribhasha aur presentation
   attribute sab par. String ke andar ka escape aur
   `url(w\.css)` ka escape asal hai, woh nahi ginna
   jaata. Saath mein var ke andar ke anjaan shabd bhi
   band hue: `--ink:banana` wala var nakli shield tha
   kyunki sub-ident gir jaate the.
2. **Escaped media feature aur media attribute.**
   `@media print and (max-width\:2000px)` aur
   `(max-width:\32 000px)` galat query hain, kabhi nahi
   lagti — purana guard decode karke pakka shield maan
   leta tha. Ulta, HTML media attribute mein CSS escape
   hota hi nahi: `media="pr\69nt"` print nahi hai,
   guard use print shield maan leta tha. Ab media query
   mein punctuation/ank escape query ko kabhi-na-lagne
   wala banata hai, aur attribute bina decode ke padha
   jaata hai. Akshar/unit escape (`max-widt\68`,
   `2000p\78`, `portrai\74`) asal hai, shield banta hai.
3. **HTML entity kinare.** `style="color&#X3A;white"`
   (bada X) purana guard nahi padhta tha — safed
   chhapta, PASS milta tha. Ulta bina-semicolon wala
   reference attribute mein agle alphanumeric akshar par
   decode nahi hota: `media="&#112rint"` print nahi
   hai, guard use shield maan leta tha. Ab ek hi pass
   mein asal HTML niyam se decode hota hai (bada/chhota
   X, named punctuation entity `&colon;`/`&bsol;` aadi,
   bina-semicolon ka attribute niyam, do baar decode
   nahi — `&#38;colon;` colon nahi hai).
4. **Bad-string aur comment.** Bina-escape newline
   string ko wahi khatm kar deta hai (bad-string token);
   uske baad wala `/*` asal comment hai aur print shield
   ko ghula deta hai:
   `content:"abc<LF>/*";color:#000` mein kaala comment
   mein hai. Purana scanner agle quote tak string maan
   kar shield bacha leta tha. Ab har scanner (comment,
   block, selector, value) bad-string par rukta hai;
   escape ke baad newline line-continuation ab bhi hai.
5. **CSS whitespace sirf tab/LF/FF/CR/space hai.** VT,
   NBSP, U+2028 aadi JS ke trim/`\s` mein aate hain par
   CSS mein ident/delim akshar hain: `color:\v#000`,
   `@media\vprint`, `color\v:#000`, `\v.x` selector,
   `!\u00a0important` — sab nakli shield the. Waisa hi
   `color-scheme:light junk`, `light\u00a0junk` aur
   `\-light` nakli light pin the. Ab trim/token jaanch
   sirf CSS whitespace par hai aur pin token se naapa
   jaata hai.
6. **Raw-text tatva ke andar nakli shield.**
   `<textarea>`, `<title>`, `<xmp>`, `<plaintext>`,
   bogus comment (`<!- ...>`, `<?...>`, `</ ...>`) aur
   script double-escape (`<!--<script></script>` ke
   baad wala hissa script text hai) ke andar ka
   `<style>` browser nahi lagata — purana guard use
   print shield maan leta tha. Ab ye hisse scan se
   hat-te hain; asal comment ke band roop (`<!-->`,
   `<!--->`, `--!>`) ke baad wala shield asal rehta
   hai, aur textarea ke apne style attribute ka rang
   ab bhi jaancha jaata hai.
7. **Encoding.** BOM wala UTF-16 page/CSS browser padh
   kar lagata hai; purana guard utf8 padh kar kuch nahi
   dekhta tha aur safed rang PASS de deta tha. Ab BOM
   (UTF-16LE/BE, UTF-8), CSS ka `@charset` aur HTML ka
   meta charset (pehle 1024 byte) asal encoding tay
   karte hain; bina unke CSS page ki encoding leti hai.
   UTF-16 print shield asal shield banta hai, sirf
   fail-closed nahi hai. Percent-encoded href
   (`w%2ecss`) asal file hai, ye pin kiya gaya.
8. **Unicode-range, font-palette, filter/blend.**
   `src` wala `@font-face` (unicode-range samet) saara
   text khaali-glyph font mein daal sakta hai — rang
   kaala, kagaz khaali. Guard font binary naap nahi
   sakta, isliye fail-closed ullanghan hai (bina `src`
   wala block inert hai).
   `@font-palette-values` ka `override-colors` safed
   ho to rang-font adrishya chhapta hai — ab jaancha
   jaata hai. `filter:invert(1)`/`brightness(10)`/
   `contrast(0)`/`blur(2px)` aur
   `mix-blend-mode:difference` (escaped keyword samet)
   kaala text safed/faded kar dete the — ab pakka
   neutral (`none`/`normal`) print override hi shield
   hai; neutral filter (`grayscale(1)`, `invert(0)`)
   sahi rehta hai.

## Asal page par leak

Koi nahi mila. Asal pages UTF-8 hain, unmein media
attribute, `@font-face`, filter/blend ya in kinaron wala
escape hai hi nahi (grep/file se jaancha), isliye kisi
page ka screen ya print CSS nahi badla. Badlaav sirf
guard core, nayi test file aur ye doc hai.

## Mutation proof

- `test/print-escape-wave41.test.mjs` ka mutation test
  saaf synthetic page mein chhah tarah ke leak daal kar
  guard fail, restore par pass saabit karta hai.
- Asal page par bhi asthaayi leak daal kar jaancha
  gaya: `poster.html` mein
  `.x-mut41{color:#fff !important}` ke saath print mein
  `color:#000 \!important` nakli shield aur
  `.y-mut41{filter:invert(1)}` daala — print guard fail
  hua, teeno ullanghan pakde gaye; file asal haalat
  mein restore ki (hash mila kar jaancha) — guard phir
  pass.

## Test count

- `node --test test/print-escape-wave41.test.mjs`:
  **10 tests, 10 pass**.
- Saare print sambandhit test ek saath (Wave 41 + 40 +
  39 + 38 + contrast guard + print-qr scheme + print-qr
  + checklist B&W sim + pilot checklist print docs):
  **153 tests, 153 pass**.
- Board/ledger/README numbers nahi badle, kuch push
  nahi hua, koi commit nahi.

## Sim ki seema (honest)

- `src` wala `@font-face` hamesha fail-closed hai,
  chahe font asal mein sahi Hindi webfont ho — guard
  glyph naap nahi sakta. Font lagana ho to pehle asal
  print karke guard ka ye niyam soch kar badalna hoga.
- Kuch galat roop jaan-boojh kar sakht maane jaate hain
  (fail-closed, jhootha pass nahi): punctuation escape
  wali declaration browser phenk deta hai, phir bhi
  guard use ullanghan deta hai; `filter:var(...)`/
  `url(...)` bhi aisa hi hai. Aisa CSS likho hi mat.
- Named entity soochi ASCII punctuation tak hai; koi
  durlabh named entity jo akshar bane, woh guard nahi
  padhta (numeric reference sab padhe jaate hain).
  SVG ke andar CDATA aur iframe fallback ke andar ka
  `<style>` guard jaanchta rehta hai (fail-closed
  disha; nakli shield ka khatra wahan bacha hai).
- `@charset` sirf asal roop (`@charset "label";` file
  ke bilkul shuru mein) padha jaata hai, meta charset
  pehle 1024 byte mein — browser ka bhi yahi niyam hai.
- Selector exact milaan par hai (Wave 37 se): zyada
  specific print override kam specific screen rang ko
  dhakta ho to bhi guard fail karega.
- Emoji, canvas bitmap, JS se bane inline style aur
  shadow DOM ke adopted stylesheet guard ke bahar hain.
- Asal print UNTESTED hai: pehla asal print pilot se
  pehle kisi asal printer par karke dekhna hai (B&W,
  background graphics band karke bhi ek copy). Users
  0, revenue ₹0, pilot gate 0/10.
