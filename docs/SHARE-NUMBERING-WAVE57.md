# Share Numbering Aur — Wave 57 (Task 348)

> **Wave 59 sweep note:** neeche ki chipka seema aur
> "coordinator badlega" integration se pehle ke hain. Wave 58
> Task 353 mein chipka ank/viram aur do-bare-link kinare band
> hue (`docs/SHARE-CHIPKA-WAVE58.md`); current board
> `docs/BOARD.md` par hai. Purana record historical hai,
> real phone/screen-reader UNTESTED barkaraar.

Wave 56 (`docs/SHARE-ANK-WAVE56.md`) mein share paste
numbering ke mile-jule ank (Devanagari+Latin) fix hue
the. Is task mein numbering ke aur roop probe se
jaanche: `1.` `1)` `(1)` `[1]` `1]` `1:` `१.` `१)`
`(१)`, Roman ank (`i.` `ii.` `iv.` `viii.` `I.` `II.`),
akshar numbering (`a.` `b.` `a)` `(a)` `A.` `B)` `क.`
`ख)`), bullet (`•` `◦` `▪` `▸` `·` `●` `-` `*` `–`
`—`), numbering ke baad link agli line par, numbering
bina space chipki (url/hash/bare/payload ke saath), do
numbered link (ek sahi ek kata — CRC faisla), aur
kata/badla link kisi numbering roop mein kabhi na
khule. Har roop akele / sahi ke saath doosra / kata /
badla jaancha gaya. Safai `src/share.js` mein hai
(`gluedBarePrefix`, `tryShareMarker` ke pehle chhote
segment chhodkar candidate, `numberingLens` strip
candidate).

**Sach:** real phone aur real screen-reader (TalkBack /
VoiceOver / NVDA) par **UNTESTED** hai. Asal WhatsApp/
Telegram/Discord/email app paste ko kaise badalta hai,
ye bhi UNTESTED hai — yahan parse/decode ka vyavhaar
bandha hai. Pilot gate 0/10, users 0, revenue ₹0.

## Probe mein mile asal bug aur fix

- **Dot ke baad numbering segment chipka sahi link
  todta tha:** `#g=g1.1.<...>`, `#g=g1.1)<...>`,
  `#g=g1.(1)<...>`, `#g=g1.ii.<...>`, `#g=g1.a.<...>`
  akele nahi khulte the (Devanagari `१.` aur bullet `•`
  chalte the, ASCII/Roman/akshar nahi). Ab pehle ek-do
  chhote segment (24 akshar tak) chhodkar bhi candidate
  banta hai — do numbering (`g1.1.a.`) aur numbering +
  shabd (`g1.1.khelo <...>`) bhi khulta hai. Sahi roop
  CRC se hi khulta hai, kata/badla kabhi nahi.
- **Numbering bina space chipki bare marker gina nahi
  jaata tha:** `1g1.<...>`, `ag1.<...>`, `12g1.<...>`,
  `khel1g1.<...>` akele chup editor landing tha, aur
  sahi link ke saath doosra game chhup jaata tha (sahi
  khul jaata, duplicate wajah nahi aati thi). Ab
  `gluedBarePrefix` in roopon ko bare candidate ginata
  hai; `bareShareLike` dot-ke-baad numbering segment
  wala bare roop (`1g1.1.<...>`) bhi share jaisa
  ginata hai, isliye `hasSharePasteMarker`/`isShareHash`
  sach bolte hain. Innocent `1g1.5 hai` / `ag1.5 hai`
  editor landing hi rehta hai.
- **Chipki numbering payload ke shuru/aakhir mein sahi
  link todti thi:** `#g=g1.1<...>`, `#g=g1.12<...>`,
  `#g=g1.a<...>`, `#g=g1.ii<...>`, `#g=g1.1-<...>`,
  `<link>1.`, `<link>a.`, `<link>ii.`, `<link>1)`,
  `<link>1-`, `<link>2. khelo` — akele nahi khulte the.
  Ab numbering strip candidate (ank/Roman/akshar,
  dash ke saath bhi, dono taraf ek saath bhi) bante
  hain aur CRC faisla karta hai. Suffix strip tabhi
  jab aage numbering viram (`.` `)` `]` `:`) ho ya
  numbering ke baad dash ho — bina viram chipka ASCII
  ank (`<link>1`) purani seema hi hai.

## Jaanche gaye kinare jo pin hue

- **Numbering pehle:** upar ke sab roop space ke saath,
  bina space chipke url/hash/bare ke saath, aur
  numbering ke baad link agli line par (naam ke saath
  bhi, indent/tab/nested bullet bhi) — akele khulta,
  count 1, doosra game duplicate, kata/badla kabhi
  nahi.
- **Dot ke baad numbering:** sab roop chipke aur space
  ke saath, do numbering, numbering + shabd, payload
  beech numbering/bullet/Roman segment — khulta hai.
- **Chipki numbering payload kinaron par:** shuru mein
  `1`/`12`/`1234`/`a`/`ii`/`viii`/`1-`/`a-`, aakhir mein
  `1.`/`12.`/`a.`/`ii.`/`1)`/`1:`/`1]`/`1-`/`a-`/`ii-`/
  ` (2)`/`•`/agla item `2. khelo`, dono taraf ek saath
  — khulta hai, doosra game duplicate, kata/badla
  kabhi nahi.
- **Do numbered link CRC faisla:** `1.`/`•`/`i.`/`a.`/
  `१.`/`-`/`*` soochi mein sahi + kata sahi khulta hai
  (dono kram), do sahi duplicate, wahi do baar khulta
  hai, agli-line soochi bhi waisi hi. Chipki bare
  doosra game (`<sahi> 1g1.<doosra>`) ab duplicate hai,
  chipki kata sahi ko khulne deta hai.
- **Markdown/quote/checkbox:** `1. [khel](<link>)`,
  `- [ ]`, `- [x]`, `**1.**`, `**•**`, `__1.__`,
  `> 1.`, hash numbering (`#1.g=g1.`, `#•g=g1.`), do
  numbering (`1. a.`, `1.a.`), bullet + numbering dono
  kram — khulta hai.
- **Budget ginati numbering mix exact:** `1.` pehle +
  dot-baad `1.` + bullet + Roman + akshar + Devanagari
  + dash + trailing `1.` wahi game = 8 khulta, count 8;
  +1 = 9 duplicate, count 9. Saat wahi + aathvaan
  doosra = duplicate.
- **Kata/badla kabhi nahi (CRC pin barkarar):** 17
  numbering roop (pehle/agli-line/chipki/dot-baad/
  shuru/aakhir) mein cut 1/3/8/20/40 aur badla akshar
  — kabhi nahi khulta, wajah ke saath invalid; sahi
  link ke saath kata roop sahi ko khulne deta hai.
- **Innocent text waisa hi:** `1. pehla 2. doosra`,
  `a. b. c.`, `i. ii. iii.`, `• bullet point`,
  `- dash wala`, `* star wala`, `१. पहला २. दूसरा`,
  `(1) note hai`, `1) ek 2) do`, `score 1.5 hai`,
  `क. ख. ग.`, `1g1.5 hai`, `ag1.5 hai`, `level1g1. hai`
  — editor landing, nishan nahi.

## Seema

- Bina viram chipka ASCII ank trailing (`<link>1`)
  payload ka ank ho sakta hai — purana pin barkarar,
  wajah ke saath invalid, sahi link ko nahi rokta.
- Entity bina semi (`#g=g1&#465<...>`) Wave 54 seema
  hi hai — numbering strip use nahi kholta.
- Chipki numbering strip candidate 20,000 akshar tak
  ke payload par bante hain; usse lambe payload mein
  separator wala numbering roop (dot-baad segment)
  khulta hai, bina-separator chipki numbering seema
  hai.
- `#g=g1.1g1.<...>` ginati 2 hoti hai (marker + chipki
  bare) par sahi link CRC se khulta hai — naam mein
  `g1.` wale purane vyavhaar jaisa.
- Address bar mein numbered link paste karne par
  browser kya karega woh browser ka faisla hai, asal
  browser UNTESTED.
- Board/ledger/README numbers coordinator badlega — is
  task mein nahi badle.

## Test

`test/share-numbering-wave57.test.mjs` — 10 test:
numbering pehle sab roop, bina space chipki
url/hash/bare, agli line link, dot-ke-baad numbering
segment bug fix, chipki numbering shuru/aakhir bug
fix, do numbered link CRC faisla, markdown/quote/
checkbox, budget mix 8/9, kata/badla CRC negative,
innocent + seema + source pin. Sirf apni test chalayi
gayi — 10 pass.
