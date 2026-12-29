# Share Chipka Aur — Wave 58 (Task 353)

> **Wave 59 sweep note:** neeche ka "coordinator badlega"
> integration se pehle ka hai — Wave 58 integration ho gaya,
> current board `docs/BOARD.md` par hai. Purana record
> historical hai, real phone/screen-reader UNTESTED barkaraar.

Wave 57 (`docs/SHARE-NUMBERING-WAVE57.md`) mein share paste
numbering ke roop fix hue the. Is task mein share link ke
aas-paas chipki numbering/text ke aur roop probe se
jaanche: chipka ank (aam viram ke saath, 5–6 ank,
ank+shabd), bracket (`[]` `()` `{}` `<>` `«»` ``,
quote, backtick, markdown bold/italic/strike/link/image,
payload ke chaaron taraf bracket), emoji (🎮 ⭐ 🔥, keycap
1️⃣, ZWJ parivaar, skin-tone, flag, payload beech mein),
Hindi vaakya (space/chipka, danda ।/॥, Hinglish
dash/underscore, prashn), aur do link chipke (bare-bare,
url-bare, ank/emoji/Hindi beech mein, bracket/emoji/Hindi
list). Har roop akele / sahi ke saath doosra / kata /
badla jaancha gaya. Safai `src/share.js` aur
`src/landing.js` mein hai.

**Sach:** real phone aur real screen-reader (TalkBack /
VoiceOver / NVDA) par **UNTESTED** hai. Asal WhatsApp/
Telegram/Discord/email app paste ko kaise badalta hai,
ye bhi UNTESTED hai — yahan parse/decode ka vyavhaar
bandha hai. Pilot gate 0/10, users 0, revenue ₹0.

## Probe mein mile asal bug aur fix

- **Chipka ank/akshar + aam viram sahi link todta tha:**
`<link>1!`, `<link>1?`, `<link>1,`, `<link>1;`,
`<link>1।`, `<link>1॥`, `<link>1…`, `<link>a!`,
`<link>a🎮`, `<link>1}` akele nahi khulte the — Wave 57
suffix strip sirf `.` `)` `]` `:` viram par chalta tha.
Sahi link ke saath ye roop doosra game chhupa deta tha
(sahi khul jaata, duplicate wajah nahi aati thi). Ab
koi bhi gair-space viram numbering strip candidate
banata hai aur CRC faisla karta hai. Space wala roop
(`<link>A khelo`) Wave 48/50 seema pin hi hai, bina
viram chipka ank (`<link>123`) bhi purani seema hai.
- **5–6 ank chipka aur ank+shabd chipka nahi khulta tha:**
`#g=g1.12345<body>`, `#g=g1.123456<body>`,
`<link>12345.`, `#g=g1.khelo<body>`,
`#g=g1.123khelo<body>`, `<link>123khelo` akele invalid
the. Ab chipka ank 6 tak strip hota hai, payload ke
shuru mein chipka shabd / ank+shabd aur aakhir mein
ank+shabd bhi strip candidate hai. Shabd+ank
(`<link>khelo123`) aur all-caps (`<link>ABC`) Wave 50
seema pin barkarar hai. 7+ ank seema hai.
- **Do bare chipke pehle payload ke aakhiri akshar par
nirbhar the:** `g1.<body>g1.<body2>` mein doosra marker
kabhi gina jaata tha kabhi nahi (body ke tail par
nirbhar) — kabhi doosra game chhup jaata tha (sirf
doosra khulta, duplicate nahi), kabhi wahi game do
baar bhi invalid tha, sahi+kata bhi CRC faisla nahi
paata tha. `<url>g1.<body2>`, `<url>123g1.<body2>` aur
`<url>123<url2>` mein bhi pehla game chhup jaata tha.
Ab lamba token peeche + lamba segment aage ho to chipka
bare marker gina jaata hai (percent-encoded parat
`%2525...3Dg1.` nahi ginti — gehri parat seema pin
barkarar), aur pehle payload ke aakhir mein chipka
`g1` / `123https` strip candidate banta hai. Do sahi
duplicate, wahi do baar khulta, sahi+kata sahi khulta
hai — dono kram mein.
- **Landing decode se alag invalid tha:** `#g=g1.<body>1&`
decode mein khulta tha par landing params value mein
viram kat jaane se invalid tha. Ab params decode fail
ho to poora hash bhi jaancha jaata hai; duplicate
pehle hi pakda jaata hai, kata/badla CRC se kabhi
nahi khulta.

## Jaanche gaye kinare jo pin hue

- **Chipka ank:** pehle/agli-line/bracket/keycap ank,
Devanagari ank, aakhir mein aam viram ke saath sab
roop, 5–6 ank shuru/aakhir, ank+shabd dono taraf —
akele khulta, count 1, doosra game duplicate, kata/
badla kabhi nahi.
- **Bracket:** `[]` `()` `{}` `<>` `«»` `` dohra/mila
bracket, sirf band/sirf khula bracket, payload chaaron
taraf bracket, Hindi/English quote, backtick, markdown
bold/italic/strike/link/image — khulta hai.
- **Emoji:** pehle/aakhir/dono taraf, hash/bare ke saath,
dot ke baad, payload beech mein, ZWJ/skin-tone/flag/
keycap, emoji+ank+bracket mila roop — khulta hai.
- **Hindi vaakya:** pehle/aakhir space aur chipka, danda/
dohra danda, dot ke baad Hindi shabd, ank wala vaakya,
prashn, Hinglish colon/dash/underscore/chipka — khulta
hai.
- **Do link chipke CRC faisla:** bare-bare, url-bare,
ank/emoji/Hindi/bracket beech mein, keycap list, Hindi
list — do sahi duplicate, wahi do baar khulta, sahi+
kata sahi khulta hai dono kram mein, count 2.
- **Budget ginati chipka mix exact:** ank+viram + bracket
+ emoji-bare + Hindi vaakya + 5 ank + shabd-prefix +
paren + danda wahi game = 8 khulta, count 8; +1 = 9
duplicate, count 9. Saat wahi + aathvaan doosra =
duplicate.
- **Kata/badla kabhi nahi (CRC pin barkarar):** 12 chipka
roop (ank+viram, 5 ank, shabd-prefix, ank+shabd,
bracket, emoji, keycap, Hindi) mein cut 1/3/8/20/40
aur badla akshar — kabhi nahi khulta, wajah ke saath
invalid; sahi link ke saath kata roop sahi ko khulne
deta hai.
- **Innocent text waisa hi:** `🎮 khel khelo`,
`[note] kuch hai`, `(123) score hai`, `मेरा गेम खेलो`,
`score 12345 hai`, `1️⃣ pehla`, `⭐⭐⭐`, `{json:1}`,
`<div>hi</div>`, `«namaste»`, `level1g1. hai` — editor
landing, nishan nahi.

## Seema

- Bina viram chipka ank (`<link>123`), space ke saath
chipka akshar (`<link>A khelo`, Wave 48/50 pin),
shabd+ank (`<link>khelo123`, Wave 50 pin), all-caps
(`<link>ABC`), 7+ ank chipka, aur `<link>1=` seema
hai — wajah ke saath invalid, sahi link ko nahi rokta.
- Marker ke beech emoji/bracket (`#g=g🎮1.<body>`,
`#g=g[1].<body>`) seema hai — wajah ke saath invalid.
- Chipka strip candidate 20,000 akshar tak ke payload
par bante hain (Wave 57 seema barkarar).
- Address bar mein chipka link paste karne par browser
kya karega woh browser ka faisla hai, asal browser
UNTESTED.
- Board/ledger/README numbers coordinator badlega — is
task mein nahi badle. Strings nahi badli gayi.

## Test

`test/share-chipka-wave58.test.mjs` — 9 test: chipka
ank/akshar + aam viram bug fix, 5–6 ank aur ank+shabd
bug fix, bracket roop, emoji roop, Hindi vaakya roop,
do link chipke CRC faisla, budget mix 8/9, kata/badla
CRC negative, innocent + seema + source pin. Sirf apni
test chalayi gayi — 9 pass. Saath mein share/landing
regression (Wave 47–57 share test, landing, share-card/
QR/compression/notice) bhi chalayi — sab pass.
