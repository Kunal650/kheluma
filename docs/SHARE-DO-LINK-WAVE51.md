# Share Do-Link Kinare — Wave 51 (Task 317)

> **Wave 53 sweep note:** budget ginati ke kinare Wave 52
> Task 322 mein aage band hue (`docs/SHARE-BUDGET-WAVE52.md`):
> percent-encoded `g1` aur `g 1.` (space wala) roop ginati se
> bahar the, isliye doosra sahi game budget ke peeche chhup
> sakta tha — ab sab roop milakar aath ki ginati mein aate
> hain, aur budget khatam hone ki Hindi wajah bhi sach hai.
> Kata/badla kabhi nahi khulta, ye pin barkaraar hai. Ye doc
> us samay ka record hai. Real phone/browser ab bhi UNTESTED
> hai.

Wave 50 (`docs/SHARE-PASTE-WAVE50.md`) ka faisla: do-link
par CRC faisla karta hai — ek sahi + ek kata/badla ho to
sahi khulta hai, do alag sahi game par Hindi wajah
(`LANDING_DUPLICATE_GAME`, "लिंक में दो गेम घुस गए हैं —
एक गेम वाला साफ़ लिंक माँगो।"), kata/badla kabhi nahi
khulta. Is task mein usi faisle ke aur kinare probe se
jaanche: wahi link do/teen baar, sahi + usi ka kata roop,
do sahi ek wrapper mein, teesra link, sahi link ke saath
nakli `G=` token, order ulta, ek sahi ek doosre app ka
link. Safai `src/share.js` mein hai (`shareCandidates`,
`shareVariantTexts`, `bareGluedMarkers`); landing
(`src/landing.js`) `sharePasteMarkerCount` se wahi ginati
lekar poore text par CRC faisla chalati hai.

**Sach:** real phone aur real screen-reader (TalkBack /
VoiceOver / NVDA) par **UNTESTED** hai. Asal WhatsApp/
Telegram/Discord/QR-scanner app mein do link paste karne
par kya hota hai, ye bhi UNTESTED hai — yahan parse/decode
ka vyavhaar bandha hai. Pilot gate 0/10, users 0,
revenue ₹0.

## Probe mein mile asal bug aur fix

- **Plain link ke saath encoded doosra link chhupa tha:**
  URL-encoded (`%23g%3Dg1....`) ya quoted-printable
  (`#g=3Dg1....`) roop akele khulta tha, par plain link
  saath ho to doosra nishan gina hi nahi jaata tha — do
  alag sahi game par pehla khul jaata tha (andaza), aur
  plain kata + encoded sahi khulta hi nahi tha. Ab ek
  parat khula roop bhi usi CRC faisle mein gina jaata
  hai: encoded doosra sahi ho to duplicate wajah, encoded
  sahi + plain kata ho to sahi khulta hai, encoded kata
  sahi ko nahi rokta. Redirect/WhatsApp wrapper ke andar
  encoded doosra game aur fragment param (`&x=...`) mein
  chhupa doosra game bhi yahi faisla paata hai.
- **Roman-chipka bare doosra link chhupa tha:**
  `khelog1....` akele khulta tha, par plain link saath ho
  to gina nahi jaata tha. Ab bare-chipka nishan bhi faisle
  mein hai — doosra sahi ho to duplicate, wahi game ho to
  khulta hai, kata + bare-chipka sahi khulta hai.
- **`king=g1....` nishan match kha jaata tha:** nishan
  dhoondhne wala match `g=g1.` poora kha kar aage badh
  jaata tha, isliye `=` ke baad saaf `g1....` kabhi nahi
  milta tha — aisa link akele editor landing par girta
  tha aur sahi link ke saath doosra sahi game chhup
  jaata tha. Ab kata hua match ek akshar aage se phir
  dhoondhta hai; `king1.abc` (bina barabar) ab bhi share
  nishan nahi hai, editor landing waisi ki waisi hai.
- **Nishan budget sab roop milakar:** pehle bare-chipka
  nau baar bhi khul jaata tha jabki plain nau baar
  duplicate tha. Ab plain + bare-chipka + encoded sab
  milakar budget bandha hai (aath tak); usse zyada hon to
  duplicate wajah, chahe sab wahi game hon.

## Jaanche gaye kinare jo pin hue

- **Wahi link do/teen baar:** space, newline, semicolon,
  bina space chipka, aath baar tak khulta hai; nauvi baar
  budget se bahar duplicate wajah.
- **Sahi + usi ka kata/badla:** dono order, chipka roop,
  teesra kata/badla saath mein, preview kata + poora
  neeche, wrapper ke andar kata text/target — sahi hi
  khulta hai.
- **Do sahi ek wrapper mein:** markdown `[url1](url2)`
  dono order, HTML anchor href/text alag, Slack
  `<url1|url2>`, bold, parentheses, JSON, quote, code
  fence, QR parsed/raw alag, WhatsApp/Telegram wrapper
  encoded do sahi, chipke do sahi — sab duplicate Hindi
  wajah ke saath, andaza kabhi nahi.
- **Teesra link:** do wahi + teesra alag, alag beech
  mein, teen alag, sahi + kata + doosra sahi, toota sahi
  + doosra sahi — do sahi kahin bhi hon to duplicate.
- **Nakli `G=` token:** `G=nakli`, khaali `g=`, `g=g1.`
  khaali payload, `g=g1.AAAA`, lamba nakli payload,
  `g=g2....` anjaan version — sahi link dono order mein
  khulta hai, nakli akele kabhi nahi khulta. Fragment
  mein nakli/khaali `g=` pehle ya baad mein, `lang` aur
  `mode=play` bache rehte hain; bada `G=` doosra sahi ho
  to duplicate.
- **Doosre app ka link:** YouTube, Instagram, Maps,
  Scratch, Pocket FM, mailto/tel, `?g=12345`,
  `#templates`, path mein `g1.abc` junk — sahi link dono
  order mein khulta hai, chipka YouTube bhi; doosre app
  ke redirect param mein asal doosra game ho to
  duplicate.

## Suraksha: kata/badla kabhi nahi khulta

Har roop ke ummeedvaar payload base64 + frame + CRC +
schema jaanch se hi khulta hai; naya scan sirf nishan
ginata hai, payload akshar kabhi andaze se nahi badalta.
Negative pin: kata+kata, teen kata, badla+kata, kata +
encoded kata, bare kata + kata, wrapper mein do kata,
kata + doosra app — kabhi nahi khulta. Dohra URL-encoded
roop, ank-chipka bare (`123g1....`) aur circled-marker
(`g①.`) akele nahi khulte, isliye sahi link ke saath woh
kata jaise maane jaate hain aur sahi ko nahi rokte;
Hindi-ank marker (`g१.`) aur bada `G1.` akele khulte
hain, isliye doosra sahi ho to duplicate wajah milti
hai. Share nishan hi na ho (`#templates`, `king1.abc`,
doosre app ka aam link) to editor landing waisi ki
waisi hai.

## Seema

- Nishan budget bandha hai: sab roop milakar aath tak.
  Usse zyada nishan hon to duplicate wajah, galat game
  kabhi nahi.
- Ek parat encoded/QP roop hi gina jaata hai; dohra
  encoded roop jaankari gayi maani jaati hai — akele bhi
  nahi khulta, sahi ke saath kata jaisa hai.
- Address bar mein do link paste karne par browser kya
  karega woh browser ka faisla hai, asal browser
  UNTESTED.
- Board/ledger/README numbers coordinator badlega — is
  task mein nahi badle.

## Test

`test/share-do-link-wave51.test.mjs` — wahi link do/teen
baar aur budget, sahi + kata/badla teesre ke saath, do
sahi ek wrapper mein, teesra link, nakli `G=` token,
encoded/QP/bare-chipka bug fix, `king=g1....` bug fix,
doosre app ka link, kata/badla negative, editor landing
+ source pin.
