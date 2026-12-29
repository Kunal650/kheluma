# Share Chipka Aur — Wave 59 (Task 358)

Wave 58 (`docs/SHARE-CHIPKA-WAVE58.md`) mein chipka ank
(aam viram ke saath, 5–6 ank, ank+shabd), bracket, emoji,
Hindi vaakya aur do link chipke fix hue the. Is task mein
ank/akshar/viram chipke aur roop probe se jaanche: viram
chipka suffix (`ab!` `ABC!` `KHELO!` `khelo123!` `a1!`
`1a1!`, comma/danda/emoji viram), dash/date chipka suffix
(`1-2` `1_2` `-123` `2026-12-29` `29/12/2026` `12-30`
`khelo-123` `123-khelo` `12KHELO` `123khelo456`), payload
shuru chipka (`g1.Khelo<body>` `g1.KHELO<body>`
`g1.ab<body>` `g1.a1<body>` `g1.khelo123<body>`
`g1.123Khelo<body>` `g1.-khelo<body>` date), bare se pehle
ank-akshar chipka (`1xg1.` `a1g1.` `a1234g1.`), do link
date/ank-dash/1x/ab!/khelo123! se chipke, aur alag-alag
payload tail wale 18 game par yahi roop. Har roop akele /
sahi ke saath doosra / kata / badla jaancha gaya. Safai
`src/share.js` mein hai.

**Sach:** real phone aur real screen-reader (TalkBack /
VoiceOver / NVDA) par **UNTESTED** hai. Asal WhatsApp/
Telegram/Discord/email app paste ko kaise badalta hai,
ye bhi UNTESTED hai — yahan parse/decode ka vyavhaar
bandha hai. Pilot gate 0/10, users 0, revenue ₹0.

## Probe mein mile asal bug aur fix

- **Viram chipka suffix nahi khulta tha:** `<link>ab!`,
`<link>ABC!`, `<link>KHELO!`, `<link>khelo123!`,
`<link>a1!`, `<link>1a1!` akele invalid the — Wave 58
viram strip sirf ank/ek akshar par chalta tha, shabd
strip sirf lowercase/Capitalized 3–12 par. Sahi link ke
saath ye roop doosra game chhupa deta tha (sahi khul
jaata, duplicate wajah nahi aati thi). Ab viram ke saath
2–12 akshar (kisi bhi case), shabd+ank aur ank+shabd+ank
strip candidate bante hain aur CRC faisla karta hai.
Bina viram `ab`/`ABC`/`khelo123` aur space wala roop
(`<link>ab khelo`) purani seema pin hi hai.
- **Dash/date chipka suffix nahi khulta tha:** `<link>1-2`,
`<link>-123`, `<link>2026-12-29`, `<link>khelo-123`,
`<link>123-khelo`, `<link>12KHELO`, `<link>123khelo456`
akele invalid the. Date/ank-dash se chipke do link
(`<url>2026-12-29<url2>`, `g1.<body>2026-12-29g1.<body2>`,
`<url>1-2<url2>`) mein pehla game chhup jaata tha (sirf
doosra khulta, duplicate nahi; sahi+kata par duplicate
galat aata tha). Ab dash/underscore/slash/plus wala
ank-ank, date, shabd-dash-ank, ank-dash-shabd (chipka
`https`/`g1` tail ke saath bhi), ank+all-caps aur
ank+shabd+ank strip candidate hain. `=` wala roop
(`<link>1=`, `<link>1=2`) seema hai — padding se ulajh
sakta hai.
- **Payload shuru chipka shabd sirf lowercase tha:**
`#g=g1.Khelo<body>`, `#g=g1.KHELO<body>`,
`#g=g1.ab<body>`, `#g=g1.a1<body>`,
`#g=g1.khelo123<body>`, `#g=g1.123Khelo<body>`,
`#g=g1.-khelo<body>`, `#g=g1.2026-12-29<body>` akele
invalid the, jabki aakhir mein `Khelo`/`123khelo` khulta
tha — shuru/aakhir asymmetry thi, doosra game chhup
jaata tha. Marker ka dot peeche seema hai, isliye ab
2–12 akshar kisi bhi case mein, shabd+ank, ank+shabd
(+ank), dash+shabd aur date prefix strip candidate
hain, CRC faisla karta hai.
- **Bare se pehle ank-akshar nishan hi nahi gina jaata
tha:** `1xg1.<body>`, `a1g1.<body>`, `a1234g1.<body>`
akele chup editor landing kholte the (wajah bhi nahi),
aur sahi link ke saath doosra game chhup jaata tha
(count 1). Ab chhota ank-akshar run chipka bare marker
ginta hai; chhota segment (`1xg1.5 hai`) ab bhi innocent
editor landing hai, kata bare wajah ke saath invalid
hai.

## Jaanche gaye kinare jo pin hue

- **Viram suffix:** `ab!` `AB!` `aB!` `Ab!` `KHELO!`
`ABC!` `khelo123!` `ABC123!` `Ab1!` `a1!` `1a1!`
`123khelo456!` aur comma/danda/emoji/semicolon viram —
akele khulta, count 1, doosra game duplicate, kata/
badla kabhi nahi.
- **Dash/date suffix:** `1-2` `1_2` `1/2` `1+2` `-123`
`_123` `2026-12-29` `29/12/2026` `12-30` `khelo-123`
`123-khelo` `12KHELO` `123khelo456` `123Khelo456`,
URL roop mein bhi — khulta hai.
- **Payload shuru:** `Khelo` `KHELO` `ab` `AB` `Ab` `aB`
`a1` `A1` `ab12` `khelo123` `123Khelo` `123KHELO`
`123khelo456` `-khelo` `_khelo` `+khelo` `-Khelo` date
dono kram — khulta hai.
- **Bare ank-akshar:** `1x` `a1` `1a` `a12` `12a`
`a1234` `1234a` bare se pehle chipka — khulta, count 1,
doosra duplicate, kata wajah ke saath invalid.
- **Do link chipke CRC faisla:** bare-date-bare,
url-date-url, url-1dash2-url, bare-1x-bare, url-1x-bare,
url-ab!-url, url-khelo123!-url — do sahi duplicate,
wahi do baar khulta, sahi+kata sahi khulta hai dono
kram mein (date roop), count 2.
- **Payload tail:** 18 alag game (alag naam/chaudai/
entity, kai tail akshar) par `ab!` `KHELO!` date `1-2`
prefix-`Khelo` bare-`1x` — sab khule, kata tail kabhi
nahi. Tail par nirbhar vyavhaar nahi mila.
- **Budget ginati chipka mix exact:** `ab!` + `KHELO!` +
date-suffix + `1-2` + prefix-`Khelo` + prefix-`khelo123`
+ bare-`1x` + date-prefix wahi game = 8 khulta, count 8;
+1 = 9 duplicate, count 9. Saat wahi + aathvaan doosra =
duplicate.
- **Kata/badla kabhi nahi (CRC pin barkarar):** 14 chipka
roop (viram suffix, dash/date, prefix, bare ank-akshar)
mein cut 1/3/8/20/40 aur badla akshar — kabhi nahi
khulta, wajah ke saath invalid; sahi link ke saath kata
roop sahi ko khulne deta hai.
- **Innocent text waisa hi:** `1xg1.5 hai`, `a1g1.5 hai`,
`level1g1. hai`, `king1.abc`, `1-2 score hai`,
`2026-12-29 ko khelo`, `ab! wah`, `ABC! wah`,
`khelo123! wah`, `score 12-30 hai` — editor landing,
nishan nahi.

## Seema

- Bina viram chipka `ab`/`ABC`/`khelo123` (Wave 50 pin),
space ke saath chipka akshar/shabd (`<link>ab khelo`,
Wave 48 pin), aur `=` wala roop (`<link>1=`,
`<link>1=2`, Wave 58 pin) seema hai — wajah ke saath
invalid, sahi link ko nahi rokta.
- Dohra-encoded parat (`%253Dg1.<body>`) ank-akshar run
jaisi dikhti hai par gehri parat seema pin barkarar hai —
bare raaste se kabhi nahi khulta, sahi link ko nahi
rokta. Isi liye ank-akshar bare ginati mein `%` separator
nahi chalta.
- Chipka strip candidate 20,000 akshar tak ke payload
par bante hain (Wave 57/58 seema barkarar); suffix strip
24 akshar tak hai.
- Address bar mein chipka link paste karne par browser
kya karega woh browser ka faisla hai, asal browser
UNTESTED.
- Board/ledger/README numbers coordinator badlega — is
task mein nahi badle. Strings nahi badli gayi.

## Test

`test/share-chipka-wave59.test.mjs` — 9 test: viram
suffix bug fix, dash/date suffix bug fix, payload shuru
bug fix, bare ank-akshar bug fix, do link chipke CRC
faisla, payload tail, budget mix 8/9, kata/badla CRC
negative, innocent + seema + source pin. Sirf apni test
chalayi gayi — 9 pass. Saath mein share/landing
regression (Wave 47–58 share test, landing, share,
share-paste-more, share-card-qr, share-notice,
share-compression) bhi chalayi — kul 180 test, sab pass.
