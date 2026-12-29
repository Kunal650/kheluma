# Print Charset Kinare Aur — Wave 43 Task 278

> **Wave 45 sweep note:** neeche wala prescan model ab current nahi hai — Wave 44 Task 283 mein guard asal browser tokenizer meta scan par gaya (`docs/PRINT-META-WAVE44.md`), aur is doc ke teen pin asal model par ulte hue. Ye doc us samay ka record hai. Asal print ab bhi UNTESTED hai.

Wave 42 ka print guard (`docs/PRINT-ENCODING-WAVE42.md`)
meta prescan aur `@charset` padhta tha, par prescan
aam HTML attribute parse tha, HTML spec ka asal
"prescan a byte stream" algorithm nahi. Is task mein
charset/encoding ke aur chhed synthetic case se
jaanche gaye aur guard ko spec ke asal algorithm par
laya gaya.

**Sach board: users 0 · revenue ₹0 · cost ₹0 · pilot gate
0/10. Asal print abhi UNTESTED hai** — ye CSS-level sim
hai, kagaz par kuch chhapa nahi hai. Guard PASS hone se
print PASS nahi hota; toner, kagaz, printer-PC ki Hindi
font, background-graphics setting aur ek-page fit asal
print par hi sach honge. Is fix se koi kamai ka daava
nahi hai.

## Chhed jo mile (purana guard sab par PASS deta tha)

Har chhed pehle synthetic case chala kar saabit kiya gaya
(purana guard PASS, jabki kagaz par safed chhapta), phir
`test/print-guard-core.mjs` mein band kiya gaya. Jaanch
ka jaal Wave 42 wala café selector tha: browser
windows-1252 mein screen `.caf<0xE9>` safed hai aur
print `.caf<EF BF BD>` kaala usse milta nahi, par guard
galti se utf-8 decode kare to dono `.caf<U+FFFD>` ban
kar nakli shield PASS de deta tha.

1. **`<!-->` aur `<!--->` band comment hain.** Spec
   mein `-->` ke do `-` wahi ho sakte hain jo `<!--`
   mein hain. Purana guard comment ke andar `-->` 
   dhundhta reh jaata tha, isliye
   `<!--><meta charset="windows-1252">` wala asal meta
   use dikhta hi nahi tha aur page utf-8 maan liya
   jaata tha.
2. **Generic tag mein tag naam slash par nahi rukta.**
   Spec mein tag naam sirf space/`>` par rukta hai,
   phir attribute padhe jaate hain.
   `<div/title="> <meta charset=windows-1252>">` mein
   prescan quote ke andar wale `>` par ruk kar meta
   ko asal dekhta hai; purana guard poora attribute
   chhod kar baad wala utf-8 meta maan leta tha.
3. **Attribute naam `=` se shuru ho sakta hai.** Naam
   khaali ho to `=` naam ka hissa hai, isliye
   `<meta = charset=windows-1252>` mein charset asal
   attribute hai. Purana guard `=` ke baad ka hissa
   khaali naam ki value maan kar kha jaata tha.
4. **Ek hi meta mein bogus charset + content.**
   Charset attribute anjaan label de to woh failure
   hai aur usi meta ke content wali ghoshna nahi
   lagti, chahe content pehle aaya ho ya baad mein —
   browser doosra meta padhta hai. Purana guard
   content par gir jaata tha. Ulta pin bhi hai: asal
   charset attribute content par jeet-ta hai, dono
   kram mein.
5. **Content mein unmatched quote.** 
   `content='text/html; charset="utf-8'` mein quote
   band nahi hai, spec extract kuch nahi deta;
   purana guard string ke ant tak ka label maan
   leta tha.
6. **Meta mein x-user-defined windows-1252 hai.**
   UTF-16 → utf-8 ki tarah ye badlaav bhi prescan
   ka hai. Wave 42 ne meta mein bhi private-use
   decode kiya tha, isliye meta `x-user-defined`
   (browser: windows-1252, screen café) ke saath
   `@charset "x-user-defined"` shield (CSS mein
   private-use akshar, café se nahi milta) nakli tha
   aur PASS deta tha. CSS `@charset` mein
   x-user-defined private-use hi rehta hai, badlaav
   sirf meta ka hai.
7. **`@charset` label pehle 1024 byte tak hai.**
   Purana guard sirf 128 byte padhta tha, isliye
   space bhara lamba label (`@charset "    …utf-8";`)
   use dikhta hi nahi tha aur page-encoding fallback
   se nakli shield PASS de deta tha. Ab label ka har
   byte spec ke dayre (0x01–0x21 ya 0x23–0x7F) mein
   jaancha jaata hai.
8. **1024 byte mein adhoora meta tag ghoshna nahi
   hai** (ye jhootha fail tha, leak nahi). Prescan
   byte khatm hone par abort hota hai; purana guard
   kata hua charset padh kar ghoshna maan leta tha.

## Pin kiye gaye asal roop (chhed nahi the)

- Meta ke baad tab/newline/slash separator asal hai
  (`<meta\tcharset=...>`, `<meta/charset=...>`).
- `@CHARSET` bada naam, ekal quote aur do space wali
  ghoshna encoding nahi badalti — woh byte kram hai
  hi nahi, page ki encoding fallback lagti hai.
- Aam band comment ke andar ka meta nakli rehta hai;
  script/title ke andar ka meta prescan asal dekhta
  hai (Wave 42 pin, ab bhi pass).

## Asal page par leak

Koi nahi mila. Asal pages UTF-8 hain, har page mein
`<meta charset="utf-8">` line 4 par asal hai
(grep se jaancha), kisi page mein windows-1252 ya
x-user-defined ghoshna nahi hai, isliye kisi page ka
screen ya print CSS nahi badla. Badlaav sirf guard
core, nayi test file aur ye doc hai.

## Wave 42 test ka ek case ulta hua

`test/print-encoding-wave42.test.mjs` ka
x-user-defined case meta ghoshna ko private-use maan
kar shield nakli kehta tha. Spec ke hisaab se meta
x-user-defined windows-1252 hai, isliye woh shield
asal hai aur woh ek assertion ab fail hoti hai
("x-user-defined café nahi hai"). Is task ke area
mein woh file nahi thi, isliye use chhua nahi gaya —
boss ko woh ek assertion ulta karna hai (shield asal
hai). Nayi test mein dono disha pin hain: meta
x-user-defined + utf-8 café shield asal, meta
x-user-defined + `@charset` x-user-defined shield
nakli.

## Mutation proof

- `test/print-charset-wave43.test.mjs` ka mutation
  test saaf synthetic page mein teen tarah ke charset
  leak (`<!-->` ke baad windows-1252 meta, bogus
  charset + content utf-8, slash wale tag ke andar
  meta) daal kar guard fail, restore par pass saabit
  karta hai.
- Asal page par bhi asthaayi leak daal kar jaancha
  gaya: `poster.html` mein
  `.x-mut43{color:#fff !important}` daala — print
  guard fail hua, ullanghan pakda gaya; file asal
  haalat mein restore ki (sha256 hash `06dad051…`
  mila kar jaancha) — guard phir pass (57/57), koi
  ullanghan nahi.

## Test count

- `node --test test/print-charset-wave43.test.mjs`:
  **11 tests, 11 pass**.
- Saare print sambandhit test ek saath (Wave 43 + 42 +
  41 + 40 + 39 + 38 + contrast guard + print-qr scheme +
  print-qr + checklist B&W sim + pilot checklist print
  docs): **175 tests, 174 pass, 1 fail** — woh ek fail
  upar wala Wave 42 x-user-defined assertion hai jo
  spec ke hisaab se ulta hona hai.
- Board/ledger/README numbers nahi badle, kuch push
  nahi hua, koi commit nahi.

## Sim ki seema (honest)

- Bina BOM/meta wala page guard utf-8 maanta hai; asal
  mein HTTP charset header ya browser locale tay karta
  hai. Hamari har page mein meta charset hai, isliye
  ye seema asal pages par nahi lagti — nayi page bina
  meta charset ke mat banao. Adhoora meta (1024 byte
  ke paar) bhi isi seema mein aata hai.
- Meta prescan pehle 1024 byte tak hai, browser ka bhi
  yahi niyam hai; uske baad wala meta ghoshna nahi hai.
- HTTP `Content-Type` charset header guard nahi dekh
  sakta (local file sim hai); woh meta par jeet-ta
  hai, isliye server par charset=utf-8 rehna chahiye.
- Selector exact milaan par hai (Wave 37 se): zyada
  specific print override kam specific screen rang ko
  dhakta ho to bhi guard fail karega.
- Emoji, canvas bitmap, JS se bane inline style aur
  shadow DOM ke adopted stylesheet guard ke bahar hain.
- Asal print UNTESTED hai: pehla asal print pilot se
  pehle kisi asal printer par karke dekhna hai (B&W,
  background graphics band karke bhi ek copy). Users
  0, revenue ₹0, pilot gate 0/10.
