# Print Meta Aur — Wave 44 Task 283

> **Wave 47 sweep note:** neeche wala meta tokenizer model aage badha — style/link/inline asal element tokenizer par Wave 45 Task 288 mein (`docs/PRINT-TOKENIZER-WAVE45.md`) aur script-escape/noscript/CDATA kinare Wave 46 Task 293 mein (`docs/PRINT-SCRIPT-ESCAPE-WAVE46.md`) band hue. Ye doc us samay ka record hai. Asal print ab bhi UNTESTED hai.

Wave 42/43 ka print guard HTML spec ke purane
prescan algorithm par tha (`docs/PRINT-ENCODING-WAVE42.md`,
`docs/PRINT-CHARSET-WAVE43.md`). Asal browser
(Blink/WebKit/Gecko) prescan nahi chalate — tokenizer
wala meta scan chalate hain: raw-text/RCDATA ke andar
ka meta ghoshna nahi hai, attribute value entity
decode hoti hai, head ke andar late meta maana
jaata hai, head ke baad late meta nahi. Is task mein
guard ko usi asal model par laya gaya
(`metaScanEncoding` in `test/print-guard-core.mjs`).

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

1. **Entity wala meta.** `charset="windows&#45;1252"`,
   `http-equiv="content&#45;type"` aur content mein
   `charset=windows&#45;1252` — parser attribute value
   entity decode karke windows-1252 maanta hai.
   Prescan label anjaan maan kar utf-8 par ruk jaata
   tha. Naam mein entity (`charset&#61;`, `<me&#116;a>`)
   ghoshna nahi banati, ye pin bhi hai.
2. **Head ke andar late meta.** 1024 byte ke baad wala
   meta, aur 1024 ki seema paar karta tag bhi, browser
   maanta hai jab woh head ke andar ho. Prescan use
   dekhta hi nahi tha. Ulta pin: head ke baad/body mein
   late meta browser nahi maanta; body mein 1024 ke
   andar wala meta asal hai.
3. **Nakli meta ke baad asal meta.** Script/title/
   style/textarea string ya attribute value ke andar
   ka `<meta charset=utf-8>` ghoshna nahi hai — baad
   wala asal windows-1252 meta jeet-ta hai. Prescan
   nakli ko asal maan kar ruk jaata tha. Ulta bhi:
   nakli windows-1252 ke baad asal utf-8 jeet-ta hai.
4. **`<!-- ... --!>` band comment hai.** Uske baad
   wala asal meta maana jaata hai; prescan `-->`
   dhundhta reh jaata tha aur abort ho jaata tha.
5. **XML ghoshna.** `<?xml version="1.0"
   encoding="windows-1252"?>` asal meta na ho to
   browser maanta hai; purana guard use bogus comment
   maan kar utf-8 par ruk jaata tha. Asal meta ho to
   meta jeet-ta hai.
6. **Ambiguous meta fail-closed hai.**
   Noscript/template/SVG/MathML ke andar ka meta
   browseron mein alag-alag hai (Blink/WebKit noscript
   aur foreign meta maante hain, Gecko nahi; template
   ke andar ka meta 1024 ke andar maana jaata hai).
   Ghoshna asal encoding se alag ho to guard
   "guard jaanch nahi sakta" ullanghan deta hai,
   chupchaap pass nahi. Asal meta pehle ho to baad
   wala noscript meta inert hai.

Pin kiye gaye asal roop: dohra charset pehla jeet-ta
hai; bogus charset attribute ke saath content wali
ghoshna nahi lagti, baad wala asal meta jeet-ta hai.

## Wave 43 ke pin ulte hain (boss ko ulta karna hai)

Asal browser model mein Wave 43 ke do pin galat hain,
isliye `test/print-charset-wave43.test.mjs` ke teen
test ab fail hote hain. Woh file is task ke area mein
nahi thi, isliye chhui nahi gayi — boss ko ye ulta
karne hain:

- "generic tag slash" test ka slash-tag hissa:
  `<div/title="> <meta charset=windows-1252>">` ke
  baad asal utf-8 meta jeet-ta hai, café jaal PASS
  hai (attribute ke andar meta ghoshna nahi hai).
  `= wala attribute naam` hissa waisa hi hai.
- "adhoora meta 1024 byte mein ghoshna nahi hai":
  head ke andar seema paar karta meta asal hai,
  café jaal FAIL hai.
- Mutation test ka slash-tag leak bhi wahi ulta hai.

Nayi test file mein teeno disha pin hain.

## Asal page par leak

Koi nahi mila. Asal pages UTF-8 hain, har page mein
`<meta charset="utf-8">` line 4 par asal hai
(grep se jaancha), kisi page mein windows-1252,
x-user-defined, XML ghoshna ya entity charset nahi
hai, isliye kisi page ka screen ya print CSS nahi
badla — screen roop untouched. Badlaav sirf guard
core, nayi test file aur ye doc hai.

## Mutation proof

- `test/print-meta-wave44.test.mjs` ka mutation test
  saaf synthetic page mein teen tarah ke meta leak
  (entity charset, script nakli meta ke baad asal
  meta, `--!>` ke baad meta) daal kar guard fail,
  restore par pass saabit karta hai.
- Asal page par bhi asthaayi leak daal kar jaancha
  gaya: `poster.html` mein
  `.x-mut44{color:#fff !important}` daala — print
  guard fail hua (1 ullanghan pakda gaya); file asal
  haalat mein restore ki (sha256 hash `06dad051…`
  mila kar jaancha) — guard phir pass, 0 ullanghan.

## Test count

- `node --test test/print-meta-wave44.test.mjs`:
  **9 tests, 9 pass**.
- Saare print sambandhit test ek saath (Wave 44 + 43 +
  42 + 41 + 40 + 39 + 38 + contrast guard + print-qr
  scheme + print-qr + checklist B&W sim + pilot
  checklist print docs): **184 tests, 181 pass, 3 fail**
  — woh teen fail upar wale Wave 43 pin hain jo asal
  browser model mein ulte hone hain.
- Board/ledger/README/CHANGELOG numbers nahi badle,
  kuch push nahi hua, koi commit nahi.

## Sim ki seema (honest)

- Bina BOM/meta/XML ghoshna wala page guard utf-8
  maanta hai; asal mein HTTP charset header, browser
  locale ya content-detection (chardet) tay karta hai,
  jo windows-1252 bhi ho sakta hai. Hamari har page
  mein meta charset hai, isliye ye seema asal pages
  par nahi lagti — nayi page bina meta charset ke
  mat banao.
- HTTP `Content-Type` charset header guard nahi dekh
  sakta (local file sim hai); woh meta par jeet-ta
  hai, isliye server par charset=utf-8 rehna chahiye.
- Late meta ka niyam browseron ka aam vyavhaar hai
  (head ke andar maana, head ke baad nahi); spec ka
  reparse wala model isse alag hai aur browser use
  nahi chalate. Noscript/template/foreign meta par
  guard fail-closed hai kyunki browser alag-alag hain.
- Selector exact milaan par hai (Wave 37 se): zyada
  specific print override kam specific screen rang ko
  dhakta ho to bhi guard fail karega.
- Emoji, canvas bitmap, JS se bane inline style aur
  shadow DOM ke adopted stylesheet guard ke bahar hain.
- Asal print UNTESTED hai: pehla asal print pilot se
  pehle kisi asal printer par karke dekhna hai (B&W,
  background graphics band karke bhi ek copy). Users
  0, revenue ₹0, pilot gate 0/10.
