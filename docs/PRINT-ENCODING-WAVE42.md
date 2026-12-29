# Print Encoding Kinare Aur — Wave 42 Task 273

> **Wave 45 sweep note:** neeche wala meta prescan model ab current nahi hai — Wave 43 mein spec prescan (`docs/PRINT-CHARSET-WAVE43.md`) aur Wave 44 Task 283 mein asal browser tokenizer meta scan (`docs/PRINT-META-WAVE44.md`) aaya. Ye doc us samay ka record hai. Asal print ab bhi UNTESTED hai.

Wave 41 ka print guard (`docs/PRINT-ESCAPE-WAVE41.md`)
BOM/UTF-16/`@charset`/meta-charset padhta tha. Is task
mein encoding ke aur chhed synthetic case se jaanche
gaye: charset ghoshna ke galat/duplicate roop, BOM ke
variant, UTF-16/UTF-32, style mein HTML entity,
`@charset`/media mein CSS escape, null byte, aur
overlong/odd encoding jahan guard ko fail-closed hona
chahiye.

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
kiya gaya. Jaanch ka jaal aksar café selector tha:
browser windows-1252 mein screen `.caf<0xE9>` safed hai
aur print `.caf<EF BF BD>` kaala usse milta nahi, par
guard galti se utf-8 decode kare to dono `.caf<U+FFFD>`
ban kar nakli shield PASS de deta tha.

1. **Meta charset regex se padha jaata tha.** Comment ya
   attribute value ke andar nakli `<meta>`,
   `data-charset`, `<meta-charset>`, bina
   `http-equiv` wala `content`, `name=description` ke
   content mein `charset=`, `<meta<null> ...>` aur CDATA
   ke andar ka meta — sab asal ghoshna maan liye jaate
   the. Ab browser wala prescan hai: pehle 1024 byte,
   comment chhod kar, tag/attribute asal parse karke
   (quote wala value `>` ko tag ka ant nahi banata,
   dohra attribute pehla jeet-ta hai). Ulta pin bhi hai:
   script/title ke andar ka `<meta>` prescan sach mein
   dekhta hai (woh raw-text nahi jaanta), woh ghoshna
   asal rehti hai.
2. **Anjaan label wala pehla meta.** Browser use chhod
   kar doosra meta padhta hai; purana guard utf-8 par
   ruk jaata tha. Entity label (`windows&#45;1252`)
   prescan mein decode nahi hota, anjaan hai;
   `charset=utf-8/` mein slash bina-quote value ka
   hissa hai, label anjaan hai; khaali `charset` aur
   replacement label (`iso-2022-cn`) bhi aage badhte
   hain. Dohra meta ho to pehla jeet-ta hai.
3. **http-equiv content ka asal roop.**
   `content='text/html; charset = "windows-1252"'` aur
   bina-quote content purana guard nahi padhta tha;
   ulta galat `http-equiv` (refresh) par bhi content ki
   ghoshna maan leta tha. Ab spec wala extract hai aur
   `http-equiv="Content-Type"` zaroori hai.
4. **utf-16 ke alias label.** `unicode`, `ucs-2`,
   `iso-10646-ucs-2`, `unicodefffe`, `csunicode` meta/
   `@charset` mein browser utf-8 maanta hai; purana
   guard sirf `utf-16` prefix dekh kar page/CSS ko
   utf-16 decode kar deta tha aur ASCII safed rang
   adrishya ho jaata tha. Ab label canonical naam se
   jaancha jaata hai.
5. **Anjaan `@charset` par fallback.** Browser page ki
   encoding leta hai, utf-8 nahi; escaped label
   (`@charset "windows\2d1252";`) aur `@charset
   "utf-32"` bhi anjaan hain. Purana guard utf-8 decode
   karke nakli shield bana deta tha.
6. **x-user-defined windows-1252 nahi hai.** 0x80–0xFF
   private-use akshar bante hain; purana guard use
   windows-1252 decode karke café shield nakli bana
   deta tha. Ab TextDecoder ka asal WHATWG decode hai.
7. **`@charset` ka kram.** Sirf stylesheet ke bilkul
   shuru ka asal roop `@charset "...";` hi `@import` se
   pehle chal sakta hai. Der se aaya, escaped naam wala
   (`@charse\74`), bina-quote wala ya `@layer` ghoshna
   ke baad wala `@charset` browser ke liye galat rule
   hai — uske baad wala `@import` der se hai, browser
   ignore karta hai. Purana guard har `@charset` ko
   chhod kar imported kaala shield maan leta tha.
   Ekal-quote aur bada naam (`@CHARSET`) shuru mein
   asal rehte hain.
8. **Null/control/U+FFFD kachra.** Tooti encoding se
   bana akshar value mein kachra ident hai:
   `color:<U+FFFD>#000`, `color:<0x01>#000`,
   `color:\0 #000` (escape roop), `opacity:1<U+FFFD>`
   nakli shield the; `@media print<U+FFFD>` aur
   `@media print<null>` mein type poora ident token hai,
   print nahi hai (purana `\b` milaan shield maan leta
   tha); inline `display:none<null>` /
   `visibility:hidden<null>` chhupana nahi hai. Ab aisi
   declaration fail-closed ullanghan hai. String ke
   andar ka U+FFFD asal text rehta hai, aur anjaan
   media feature mein U+FFFD value asal ident hai —
   query lag sakti hai, safed chhupaya nahi jaata.
9. **Mutation mein mila: title ke baad inline style
   adrishya tha.** Raw-text tatva ka khulne wala tag
   rakhne wala strip use hi bina-band tatva maan kar
   baaki poora page kha jaata tha — `<title>` ke baad
   ka har inline safed rang PASS de deta tha. Ab rakha
   gaya tag naam badal kar rehta hai; textarea ka apna
   style attribute bhi jaancha jaata hai.

## Pin kiye gaye asal roop (chhed nahi the)

- UTF-32 browser encoding hai hi nahi: `FF FE 00 00`
  BOM utf-16le + null hai, utf-32 mein likha shield
  nahi lagta; `@charset "utf-32"` anjaan label hai.
- UTF-16BE BOM shield asal hai; dohra UTF-8 BOM doosre
  BOM ko U+FEFF kachra banata hai, shield nakli hai;
  UTF-8 BOM `@charset` par jeet-ta hai.
- Overlong UTF-8 (`.caf<C0 A9>`) dono taraf
  U+FFFD U+FFFD banta hai — shield asal mein milta
  hai, browser bhi wahi karta hai.
- `<style>` raw text hai, uske andar entity
  (`color&#58;#000`) decode nahi hoti, shield nakli
  hai; media/style attribute mein entity decode hoti
  hai (`media="&#112;rint"`, `color&Tab;:white`,
  `wh&#92;69te` safed pakde jaate hain).

## Asal page par leak

Koi nahi mila. Asal pages UTF-8 hain, meta charset asal
hai, unmein inline style attribute hai hi nahi
(grep/file se jaancha), isliye kisi page ka screen ya
print CSS nahi badla. Badlaav sirf guard core, nayi
test file aur ye doc hai.

## Mutation proof

- `test/print-encoding-wave42.test.mjs` ka mutation
  test saaf synthetic page mein teen tarah ke encoding
  leak (nakli meta comment, `charset=unicode` safed,
  `@media print<U+FFFD>` nakli shield) daal kar guard
  fail, restore par pass saabit karta hai.
- Asal page par bhi asthaayi leak daal kar jaancha
  gaya: `poster.html` mein `.x-mut42{color:#fff
  !important}` ke saath `@media print<U+FFFD>` nakli
  shield aur `style="color:#fff;display:none<null>"`
  daala — print guard fail hua, dono ullanghan pakde
  gaye; file asal haalat mein restore ki (sha256 hash
  `06dad051…` mila kar jaancha) — guard phir pass,
  koi ullanghan nahi.

## Test count

- `node --test test/print-encoding-wave42.test.mjs`:
  **11 tests, 11 pass**.
- Saare print sambandhit test ek saath (Wave 42 + 41 +
  40 + 39 + 38 + contrast guard + print-qr scheme +
  print-qr + checklist B&W sim + pilot checklist print
  docs): **164 tests, 164 pass**.
- Board/ledger/README numbers nahi badle, kuch push
  nahi hua, koi commit nahi.

## Sim ki seema (honest)

- Bina BOM/meta wala page guard utf-8 maanta hai; asal
  mein HTTP charset header ya browser locale tay karta
  hai. Hamari har page mein meta charset hai, isliye
  ye seema asal pages par nahi lagti — nayi page bina
  meta charset ke mat banao.
- Meta prescan pehle 1024 byte tak hai, browser ka bhi
  yahi niyam hai; uske baad wala meta ghoshna nahi hai.
- Kuch galat roop jaan-boojh kar sakht maane jaate hain
  (fail-closed, jhootha pass nahi): value mein
  U+FFFD/control wala declaration browser phenk deta
  hai, phir bhi guard use ullanghan deta hai — aisa
  CSS likho hi mat, encoding theek karo.
- Selector exact milaan par hai (Wave 37 se): zyada
  specific print override kam specific screen rang ko
  dhakta ho to bhi guard fail karega.
- Emoji, canvas bitmap, JS se bane inline style aur
  shadow DOM ke adopted stylesheet guard ke bahar hain.
- Asal print UNTESTED hai: pehla asal print pilot se
  pehle kisi asal printer par karke dekhna hai (B&W,
  background graphics band karke bhi ek copy). Users
  0, revenue ₹0, pilot gate 0/10.
