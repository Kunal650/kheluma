# Share Budget Kinare — Wave 52 (Task 322)

> **Wave 53 sweep note:** neeche "board/ledger/README numbers
> coordinator badlega" integration se pehle ki haalat hai —
> Wave 52 integration ho gaya hai, current board
> `docs/BOARD.md` par hai. Budget aath, kata/badla kabhi nahi
> khulta — ye pin barkaraar hai. Ye doc us samay ka record
> hai. Real phone/browser ab bhi UNTESTED hai.

Wave 51 (`docs/SHARE-DO-LINK-WAVE51.md`) mein candidate
budget sab roop (plain + bare-chipka + encoded) milakar
aath bandha tha. Is task mein budget ke kinare probe se
jaanche: sahi link 9th position par, budget bharne wale
nakli candidate, encoded+bare+plain+QP mix ginati, do
sahi game budget ke andar/bahar, kata/badla budget ke
baad, aur budget khatam hone par Hindi wajah sach hai ya
chup-chaap fail. Safai `src/share.js` mein hai
(`findShareMarkers`, `structuralPercentDecode`,
`shareCandidates`, `shareVariantTexts`); wajah
`src/error-messages.js` ke `LANDING_DUPLICATE_GAME` mein.

**Sach:** real phone aur real screen-reader (TalkBack /
VoiceOver / NVDA) par **UNTESTED** hai. Asal WhatsApp/
Telegram/Discord/QR-scanner app mein aath se zyada link
paste karne par kya hota hai, ye bhi UNTESTED hai — yahan
parse/decode ka vyavhaar bandha hai. Pilot gate 0/10,
users 0, revenue ₹0.

## Probe mein mile asal bug aur fix

- **Percent-encoded `g1` ginati se bahar tha:**
  `#g=%67%31....` (aur `%47%31`, `%671`, `g%31`, bare
  `%67%31....`, entity se bana `&#37;67&#37;31....`) akele
  khulta tha, par candidate gina hi nahi jaata tha — sahi
  link ke saath doosra sahi game chhup jaata tha (pehla
  khul jaata, andaza), aath wahi link ke baad 9th par
  doosra game bhi chhup jaata tha, aur aath percent-g1
  wahi link ek saath khulte hi nahi the. Ab
  `structuralPercentDecode` `%67/%47` (g/G) aur `%31` (1)
  bhi kholta hai: akele khulta hai, doosra sahi ho to
  duplicate wajah, kata + percent sahi khulta hai, aath
  wahi khulta hai, nauvaan budget se bahar.
- **`g 1.` (g aur ank ke beech space) ginati se bahar
  tha:** `#g=g 1....`, tab/newline/NBSP wala roop,
  `#g = g 1 . ....` aur `#g=g%201....` akele khulte the
  (payload saaf karte waqt space ud jaata hai) par gine
  nahi jaate the — wahi chhupne wala bug. Ab nishan
  dhoondhne wala match `g` aur ank ke beech space leta
  hai aur percent-space (`%20/%09/%0a/%0d`) bhi khulta
  hai. Shabd ke aakhir wala `king 1.5` ab bhi share
  nishan nahi hai, editor landing waisi ki waisi hai.
- **Hindi wajah jhooth thi:** budget khatam hone par —
  nau wahi link, aath nakli + ek sahi, ya do kata link —
  wajah bolti thi "लिंक में दो गेम घुस गए हैं", jabki do
  game the hi nahi. Chup-chaap fail nahi tha (landing
  invalid hi thi), par wajah sach nahi thi. Ab wajah hai
  "लिंक में दो गेम या बहुत सारी चिपकी चीज़ें घुस गई हैं —
  एक गेम वाला साफ़ लिंक माँगो।" (English/Hinglish bhi
  waisa hi sach). Code wahi `LANDING_DUPLICATE_GAME` hai.
- **Shabd-chipka percent-bare chup girta tha:**
  `khelo%67%31....` kata ho to akele editor landing par
  gir jaata tha, wajah bole bina. Ab variant roop mein
  dikhne wala nishan bhi `hasSharePasteMarker` mein gina
  jaata hai — invalid wajah ke saath.

## Jaanche gaye kinare jo pin hue

- **Sahi link 9th position par:** saat kata + sahi 8th
  khulta hai; aath kata (plain/encoded/QP/bare) + sahi
  9th, sahi pehle + aath kata, nau wahi link — sab
  duplicate wajah, andaza kabhi nahi. Aath wahi link
  budget ke andar khulta hai.
- **Budget bharne wale nakli candidate:** chhota nakli
  (`#g=g1.AAAA`, khaali `g1.`, `version g1.5` wala
  zikr, doosre app ka `/g1.abc` path, lamba nakli
  payload, QP/encoded/bare/`king=` nakli) bhi candidate
  gina jaata hai — saat nakli + sahi khulta hai, aath
  nakli + sahi 9th duplicate wajah. Chhota candidate
  andaze se nahi chhoda jaata kyunki toote/wrap hue asal
  link ka pehla tukda bhi chhota ho sakta hai; budget
  kaam ki seema bhi hai.
- **Mix ginati exact:** plain2+bare2+encoded2+QP2 wahi
  game = 8 khulta hai, +1 = 9 duplicate; plain3+bare3+
  encoded2 = 8, +1 encoded = 9; encoded4+QP4 wahi = 8,
  encoded4 sahi + QP4 doosra = 8 par do sahi duplicate,
  usi mix ke baad plain doosra 9th bhi duplicate.
  `sharePasteMarkerCount` bhi wahi ginati deta hai.
- **Do sahi budget andar/bahar:** chhe nakli + do sahi
  = 8 duplicate, saat nakli + do sahi = 9 duplicate;
  saat wahi + doosra (encoded/QP/bare/percent-g1/
  space-g-1/plain kisi roop mein) = 8 duplicate, aath
  wahi + doosra 9th bhi duplicate — koi roop budget ke
  peeche chhupta nahi.
- **Kata/badla budget ke baad bhi kabhi nahi:** nau
  kata, aath kata + badla 9th, kata+badla, teen kata,
  percent-g1 kata, space-g-1 kata, percent kata + space
  kata — kabhi nahi khulta (CRC pin barkarar). Sahi +
  percent/space kata khulta hai; aath percent kata +
  sahi 9th budget se bandha hai.

## Seema

- Nishan budget bandha hai: sab roop milakar aath tak,
  nakli/chhote candidate sahit. Usse zyada hon to sach
  wajah ke saath duplicate, galat game kabhi nahi, aur
  sahi game 9th par ho to bhi nahi khulta — saaf ek
  game wala link maangna hi upaay hai.
- Ek parat encoded/QP roop hi gina jaata hai; dohra
  encoded roop (`%2523g%253Dg1....`) aur percent-colon
  (`#g=g1%3A....`) akele nahi khulte, isliye sahi link
  ke saath woh kata jaise maane jaate hain aur sahi ko
  nahi rokte.
- Address bar mein aath se zyada link paste karne par
  browser kya karega woh browser ka faisla hai, asal
  browser UNTESTED.
- Board/ledger/README numbers coordinator badlega — is
  task mein nahi badle.

## Test

`test/share-budget-wave52.test.mjs` — sahi link 9th
position, nakli candidate budget, mix ginati 8/9, do
sahi andar/bahar har roop mein, percent-g1/space-g-1
bug fix, kata/badla CRC negative, Hindi wajah sach +
editor landing + source pin. Saath mein purane share
tests (Wave 47/48/50/51, share, landing, error-messages,
Hindi copy) chalaye gaye.
