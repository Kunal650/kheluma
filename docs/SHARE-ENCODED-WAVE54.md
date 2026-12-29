# Share Encoded Aur — Wave 54 (Task 333)

> **Wave 55 sweep note:** neeche "board numbers
> coordinator badlega" integration se pehle ki haalat hai
> — Wave 54 integration ho gaya hai, current board
> `docs/BOARD.md` par hai. Neeche ki seema ab bhi waisi
> hai. Ye doc us samay ka record hai. Real
> phone/screen-reader ab bhi UNTESTED hai.

Wave 52/53 (`docs/SHARE-BUDGET-WAVE52.md`,
`docs/SHARE-ENCODED-WAVE53.md`) mein candidate budget aath
bandha tha aur ek parat encoded roop khulta + gina jaata
tha. Is task mein encoded/paste roop ke aur kinare probe
se jaanche (lagbhag 70 roop, har roop akele / sahi ke
saath doosra / kata / badla): markdown-escape, doosri
Bharatiya lipi ke ank, QP soft break aur QP UTF-8,
unicode-space encoded, keycap marker, bina-semicolon
entity, payload poora encoded (percent/QP/entity/uesc/
xesc), aur wrap roop (markdown link, angle, HTML anchor,
WhatsApp bold, code fence, email quote, CRLF wrap).
Safai `src/share.js` mein hai (`digitFold`,
`foldCodepoint`, `utf8Fold`, `normalizeSharePaste`,
`structuralPercentDecode`, `qpDecode`, `findShareMarkers`).

**Sach:** real phone aur real screen-reader (TalkBack /
VoiceOver / NVDA) par **UNTESTED** hai. Asal WhatsApp/
Telegram/Discord/email app paste ko kaise badalta hai, ye
bhi UNTESTED hai — yahan parse/decode ka vyavhaar bandha
hai. Pilot gate 0/10, users 0, revenue ₹0.

## Probe mein mile asal bug aur fix

- **Markdown-escaped link chup editor tha:**
  `\#g\=g1\....` aur bare `g1\....` akele editor landing
  par girte the (wajah bhi nahi), ginati 0 thi — sahi link
  ke saath doosra sahi game chhup jaata tha. Ab
  `normalizeSharePaste` CommonMark punctuation escape
  (`\#`, `\=`, `\.`, `\_` aadi) kholta hai; `\g`/`\d`
  jaise gair-punctuation escape waisi ki waisi rehti hai,
  isliye Windows path jaisi innocent text nahi badalti.
- **Doosri Bharatiya lipi/Urdu ank ginati se bahar the:**
  Bengali `g১.`, Punjabi `g੧.`, Gujarati `g૧.`, Odia
  `g୧.`, Tamil `g௧.`, Telugu `g౧.`, Kannada `g೧.`,
  Malayalam `g൧.`, Urdu `g۱.` — akele nahi khulte the,
  ginati 0, doosra game chhup jaata tha, jabki Hindi
  `g१.` aur Arabic-Indic `g١.` khulte the. Payload ke
  ank in lipiyon mein badal jaayein to link corrupt girta
  tha. Ab marker, bare-chipka, payload-ank rescue
  (`hindiDigitText`) aur entity/uesc/percent-UTF8/QP-UTF8
  fold sab in ank ko ASCII ank maante hain. Chipke
  numbering ank (trailing/leading) ka purana niyam waisa
  hi hai — blanket badlaav nahi kiya, warna chipka ank
  payload ban jaata.
- **QP soft break marker ke beech ginati se bahar tha:**
  email quoted-printable ka `g=\r\n1....`, `g1=\n....`,
  bare `g=\n1....` akele nahi khulta tha aur doosra game
  chhup jaata tha; payload ke beech soft break khulta
  tha. Ab marker-ank/dot se pehle wala soft break
  normalize mein judta hai aur `qpDecode` mein bhi.
  Plain wrap `#g=\n g1....` soft break nahi maana jaata,
  woh pehle jaisa khulta hai (pin test se pakda gaya tha).
- **QP UTF-8 sequence nahi khulta tha:** `=E0=A5=A7`
  (Hindi ank), `=EF=BD=87...` (fullwidth g1.), `=E2=80=89`
  (thin space) — percent-UTF8 roop khulte the, QP roop
  ginati se bahar the. Ab `qpDecode` UTF-8 byte sequence
  ko wahi fold deta hai jo percent roop ko milta hai
  (`utf8Fold`: fullwidth, Bharatiya/Urdu ank, unicode
  space, adrishya; overlong/gadbad sequence nahi khulta).
  `structuralPercentDecode` bhi ab wahi generic fold
  istemaal karta hai, isliye percent-UTF8 Bengali/Urdu
  ank aur thin/line-separator space bhi khulte + gine
  jaate hain.
- **Unicode-space encoded plain ke barabar nahi tha:**
  plain thin space `g\u20091.` khulta tha par
  `g&#8201;1.`, `g\u20091.` (uesc), `g%E2%80%891.`,
  `g&thinsp;1.`, narrow-NBSP/line-separator entity —
  ginati 0, doosra game chhup jaata tha. Ab
  `foldCodepoint` sab unicode space (U+1680,
  U+2000–U+200A, U+2028/2029, U+202F, U+205F) ko space
  fold karta hai aur named entity `thinsp/ensp/emsp/
  hairsp` bhi khulti hai.
- **Keycap marker mein ank ud jaata tha:** `g1️⃣.` mein
  keycap safai `1️⃣` poora hata deti thi, marker toot
  jaata tha, ginati 0. Ab marker jagah (`g1️⃣.`) aur
  `#️⃣` mein ank/hash bachta hai; chipka keycap ank
  (`url1️⃣`) pehle jaisa payload nahi maana jaata.
- **Bina-semicolon numeric entity chup tha:**
  `g1&#46....`, `g1&#x2e....`, `g&#61g1....` (browser
  inhe padhta hai) bare roop mein chup editor par girte
  the. Ab semicolon ke bina wala numeric entity tab
  khulta hai jab agla akshar ank/hex na ho — ank se
  shuru payload par ye ambiguous hai, wahan seema pin
  hai (wajah ke saath invalid, khulta nahi).

## Jaanche gaye kinare jo pin hue

- **Har naya roop ek-parat niyam par:** akele khulta hai,
  count 1, `hasSharePasteMarker`/`isShareHash` sach, sahi
  ke saath doosra game dono kram mein duplicate wajah,
  wahi game khulta hai, kata + sahi khulta hai, sahi +
  kata khulta hai.
- **Kata/badla kabhi nahi (CRC pin barkarar):** markdown-
  escaped, Bengali-ank, QP-softbreak, thin-entity, keycap
  roop mein cut 1/3/8/20/40 aur badla akshar — kabhi
  nahi khulta, wajah ke saath invalid. Baaki sab roop
  mein bhi kata/badla akela na-khule pin hai.
- **Budget ginati naye mix exact:** plain + markdown +
  Bengali + QP-softbreak + thin-entity + keycap +
  QP-UTF8 + entity-nosemi wahi game = 8 khulta hai,
  count 8; +1 = 9 duplicate, count 9. Saat wahi +
  aathvaan doosra = duplicate. Nakli Bengali candidate
  (`#g=g১.AAAA`) bhi budget bharta hai: saat nakli +
  sahi khulta hai, aath nakli + sahi 9th duplicate.
- **Payload poora encoded + wrap:** payload percent/QP/
  entity/uesc/xesc poora, markdown link, angle wrap,
  HTML anchor, WhatsApp bold, code fence, email-quote
  wrap, 76-char CRLF wrap — sab ek-parat niyam par pin.
- **Innocent text waisa hi:** `king\=31\.5`, `price \#5
  hai`, `score ১.৫ hai`, `1️⃣ pehla`, `a=b\nc`,
  `path C:\games\khel`, `&#8201;`, `version g\1.5` —
  editor landing, nishan nahi. Naye fold se koi jhootha
  nishan nahi bana.

## Seema

- Circled/superscript ank marker (`g①.`) Wave 50/51 ki
  seema hi hai — nahi khulta, sahi link ke saath
  kata-jaisa. Math-bold (`𝐠𝟏.`), danda dot (`g1।`),
  named entity bina semicolon (`g1&period....`) bhi
  seema hai: wajah ke saath invalid, sahi ko nahi rokta.
- Dohra encoded payload char (`%252D`) kata-jaisa hai,
  counted par khulta nahi — gehri parat ka Wave 53
  niyam barkarar.
- Address bar mein encoded link paste karne par browser
  kya karega woh browser ka faisla hai, asal browser
  UNTESTED.
- Board/ledger/README numbers coordinator badlega — is
  task mein nahi badle.

## Test

`test/share-encoded-wave54.test.mjs` — 10 test:
markdown-escape, Bharatiya/Urdu ank (9 lipi + payload +
encoded), QP soft break/UTF-8, unicode-space encoded,
keycap + bina-semicolon entity, payload-poora-encoded +
wrap, budget mix 8/9, kata/badla CRC negative, innocent
editor landing, seema + source pin. Saath mein purane
share/landing/error tests chalaye gaye — 173 pass.
