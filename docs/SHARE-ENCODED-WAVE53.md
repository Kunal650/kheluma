# Share Encoded Roop — Wave 53 (Task 327)

> **Wave 55 sweep note:** encoded/paste roop ke aur kinare
> Wave 54 Task 333 mein band hue
> (`docs/SHARE-ENCODED-WAVE54.md`): markdown-escape, 9
> Bharatiya lipi + Urdu ank, QP soft-break/UTF-8,
> unicode-space encoded, keycap marker aur bina-semicolon
> entity ab khulte bhi hain aur budget ginati mein bhi
> aate hain. Neeche seema ki kuch baatein (circled/
> math-bold ank, gehri encoded parat) Wave 54 doc mein bhi
> seema hi hain. Neeche "board numbers coordinator
> badlega" integration se pehle ki haalat hai — current
> board `docs/BOARD.md` par hai. Ye doc us samay ka record
> hai. Real phone/screen-reader ab bhi UNTESTED hai.

Wave 52 (`docs/SHARE-BUDGET-WAVE52.md`) mein candidate
budget sab roop milakar aath bandha tha aur percent-g1 /
space-g-1 ginati bug fix hue the. Is task mein encoded
share link ke aur roop/kinare probe se jaanche:
double/triple-encoded, mixed encoded+plain do-link,
encoded kata/badla link, unicode/fullwidth encoded, aur
budget ginati encoded roopon ke saath. Safai
`src/share.js` mein hai (`structuralPercentDecode`,
`sharePasteText`, `asciiEntity`, `hasSharePasteMarker`).

**Sach:** real phone aur real screen-reader (TalkBack /
VoiceOver / NVDA) par **UNTESTED** hai. Asal WhatsApp/
Telegram/Discord/QR-scanner app encoded link ko kaise
badalta hai, ye bhi UNTESTED hai — yahan parse/decode ka
vyavhaar bandha hai. Pilot gate 0/10, users 0, revenue ₹0.

## Probe mein mile asal bug aur fix

- **Percent whitespace ginati se bahar tha:**
  `#g=g%0B1....`, `%0C` aur `%A0` (vtab/formfeed/NBSP)
  akele khulte the (payload saaf karte waqt whitespace ud
  jaata hai) par candidate gine hi nahi jaate the — sahi
  link ke saath doosra sahi game chhup jaata tha, saat/aath
  plain ke baad bhi pehla khul jaata tha, aur aath wahi
  link ek saath khulte hi nahi the. Ye Wave 52 ke
  percent-g1 bug ki hi doosri shakal thi. Ab
  `structuralPercentDecode` `%0b/%0c/%a0` bhi kholta hai.
- **Percent-colon nahi khulta tha:** plain `g1:` khulta
  hai par `#g=g1%3A....` nahi khulta tha (Wave 52 mein
  seema likhi thi). Ab `%3a` bhi khulta hai aur gina
  jaata hai — plain ke barabar.
- **Shabd-chipka bare encoded akele nahi khulta tha:**
  `khelo%67%31....`, `khelog1%2E....`, `khelog1=2E....`
  (QP), `khelo=67=31....` gine jaate the, sahi ke saath
  duplicate bhi hota tha, par akele invalid girte the
  jabki plain `khelog1....` khulta hai. Wajah:
  `sharePasteText` variant sirf tab chunta tha jab variant
  mein marker mile, bare-chipka nishan marker nahi hota.
  Ab variant mein bare-jaisa nishan bhi chuna jaata hai;
  plain bare sahi ho to variant se nahi badla jaata
  (payload bigadne ka dar nahi).
- **Unicode/fullwidth encoded chup editor tha:**
  fullwidth UTF-8 percent (`%EF%BC%83%EF%BD%87...`),
  poora fullwidth link URL-encoded, entity/uesc fullwidth
  (`&#xff47;&#xff11;&#xff0e;....`, `\uff47\uff11\uff0e....`),
  Hindi/Arabic ank UTF-8 percent (`%E0%A5%A7`, `%D9%A1`),
  NBSP/ideographic space/dot UTF-8 percent, ZWSP UTF-8
  percent — ye sab ya to nahi khulte the ya chup editor
  landing par girte the, jabki inke plain roop khulte
  hain. Ab ek parat mein ye sab khulte + gine jaate hain
  (`structuralPercentDecode` UTF-8 percent sequence,
  `asciiEntity` fullwidth/Hindi-ank/NBSP/adrishya).
  Entity/uesc/QP vtab/NBSP (`&#11;`, `\u00a0`, `=0B`) bhi
  waisa hi khulta hai.
- **Tehra encoded chup editor tha:** double-encoded
  (`%2523g%253Dg1....`) wajah bolta tha par triple/quad
  encoded chup editor par girta tha. Ab
  `hasSharePasteMarker` bandhi 4 peel tak `%25` parat
  kholkar nishan dekhta hai — gehri parat khulti nahi
  (kata jaisi, sahi ko nahi rokti), par wajah bolti hai.

## Jaanche gaye kinare jo pin hue

- **Double/triple-encoded:** akele kabhi nahi khulta,
  landing invalid wajah ke saath, budget candidate nahi
  gina jaata, sahi link ke saath kata jaisa (sahi khulta
  hai), nau double wahi bhi nahi khulta, aath plain +
  double doosra bhi sahi khulta hai. Chhathi parat se
  gehra wajah bhi nahi — bandha kaam, seema pin hai.
- **Mixed encoded+plain do-link:** plain+enc wahi dono
  kram mein khulta hai, plain+enc doosra dono kram mein
  duplicate, enc kata + plain sahi, plain kata + enc
  sahi, enc badla + plain sahi, fullwidth/QP + plain —
  sab sahi faisla, andaza kabhi nahi.
- **Encoded kata/badla kabhi nahi (CRC pin):** enc kata
  cut 1/2/3/5/8/12/20/40, enc fullwidth kata, enc badla,
  percent-colon/vtab/bare-glued/fullwidth-UTF8 badla, do
  enc kata — kabhi nahi khulta, wajah ke saath invalid.
- **Budget ginati encoded mix exact:** plain+enc+
  percent-colon+percent-vtab+bare-glued-pct+fullwidth-
  UTF8+QP+entity-fullwidth wahi game = 8 khulta hai,
  count 8; +1 = 9 duplicate, count 9. Mix7 wahi + enc
  doosra = 8 duplicate. Aath enc wahi + vtab doosra 9th
  duplicate. Nakli encoded candidate (`#g=g1%3AAAAA`,
  `#g=g%0B1.AAAA`, fullwidth-UTF8 nakli, bare-glued-pct
  nakli) bhi budget bharta hai: saat nakli + sahi khulta
  hai, aath nakli + sahi 9th duplicate.
- **Innocent text waisa hi:** `king=31.5`, `king%31.5`,
  `king 1.5 hai`, `100%25 sure`, `g%253D`, `price %0B
  test`, aam URL, `#templates` — editor landing, nishan
  nahi. Naye decode se koi jhootha nishan nahi bana.

## Seema

- Ek parat encoded roop khulta + gina jaata hai; doosri
  parat se gehra (double/triple/quad) khulta nahi, kata
  jaisa maana jaata hai, sirf wajah bolta hai. Chhathi
  parat se gehra wajah bhi nahi bolta (4 peel bandha).
- Control-byte percent (`%00`, `%1F`, `%7F`, `%85`) aur
  math-bold/one-dot-leader jaise unicode roop nahi
  khulte; `#g=` roop mein wajah ke saath invalid hain,
  sahi link ke saath kata jaise hain.
- Address bar mein encoded link paste karne par browser
  kya karega woh browser ka faisla hai, asal browser
  UNTESTED.
- Board/ledger/README numbers coordinator badlega — is
  task mein nahi badle.

## Test

`test/share-encoded-wave53.test.mjs` — percent whitespace
bug fix, percent-colon, bare-glued encoded, unicode/
fullwidth encoded, double/triple-encoded wajah + seema,
mixed encoded+plain do-link, encoded kata/badla CRC
negative, budget ginati encoded mix 8/9, innocent editor
landing + source pin. Saath mein purane share tests
(Wave 47/48/50/51/52, share, landing, error-messages,
Hindi copy, compression) chalaye gaye — 140 pass.
Load-time size pin bhi pass (591.8/650 KiB raw).
