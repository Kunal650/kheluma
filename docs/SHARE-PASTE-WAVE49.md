# Share Paste Aur Roop — Wave 49 (Task 307)

> **Wave 51 sweep note:** neeche seema (separator run 64,
> bullet-skip jod 64) aur "do link ek saath nahi khulte" wala
> duplicate pin Wave 50 Task 312 mein badla
> (`docs/SHARE-PASTE-WAVE50.md`) — ek hi sahi game CRC se sabit
> ho to khulta hai, do alag sahi ab bhi duplicate wajah dete
> hain; jod budget ab payload lambai ke hisaab se hai.
> Kata/badla kabhi nahi khulta, woh barkaraar hai. Ye doc us
> samay ka record hai. Real phone/browser ab bhi UNTESTED hai.

Wave 48 (`docs/SHARE-PASTE-SAAF-WAVE48.md`, Task 302) ne vaakya
mein chipka link, wrapper, aakhir ke nishan, chhupe nishan,
URL-encoded roop aur scheme/`#` roop saaf kiye the. Is task
mein aur asal paste-bigad roop probe se jaanche (95 roop) —
pehle probe mein 28 roop poora sahi link hote hue bhi
invalid/edit khol rahe the, ab unmein se 27 khulte hain
(bacha ek: payload ka `_` en-dash ban jaye, woh jaankari gayi
maankar nahi khulta). Safai `src/share.js` mein hai
(`normalizeSharePaste`, `tokenSegmentsDetailed`, jod-ummeedvaar)
aur landing (`src/landing.js`) wahi raasta leti hai — landing
code badla nahi.

**Sach:** real phone aur real screen-reader (TalkBack /
VoiceOver / NVDA) par **UNTESTED** hai. Asal WhatsApp/
Telegram/QR-scanner app mein ye roop paste/scan karne par kya
hota hai, ye bhi UNTESTED hai — yahan parse/decode ka vyavhaar
bandha hai. Pilot gate 0/10, users 0, revenue ₹0.

## Ab khulne wale roop

- **Emoji ke saath aur beech mein:** `🔗link` bina space, ZWJ
  family/flag/variation-selector/keycap emoji aakhir mein
  (keycap `1️⃣` poora emoji hai, chipka ank nahi — akela chipka
  ank ab bhi nahi khulta), aur tukdo ke beech emoji
  (`tukda🎮tukda`, emoji apni line par, skin-tone emoji).
  Separator ab token-akshar na ho aisa koi bhi chhota run hai
  (64 akshar tak): emoji, bracket, danda, Hindi shabd,
  dot/comma/pipe, quote — tukde judkar khulte hain, shabd
  payload mein nahi ghuste. `%3C` jaisa roop separator nahi
  banta, wahin ruk jaata hai.
- **Line break beech mein:** CRLF/CR/tab/form-feed/U+2028/
  U+2029 ke saath NEL (U+0085), indent wrap, bullet line
  (`- tukda` / `- tukda`), numbered line (`1.` / `2.`), dohra
  quote wrap, hyphen-wrap (`tukda-` agli line), email
  quoted-printable soft break (`tukda=` agli line), break
  `#g=`/`g1.` ke baad, grouped-space payload, table pipe row.
  Bullet/number tukda chhodkar jod aur line-aakhir `-`/`=`
  hatakar jod ummeedvaar hain.
- **Hindi vaakya mein:** bina space chipka Hindi shabd pehle/
  baad/dono taraf, bare payload Hindi shabdo ke beech, Hindi
  shabd tukdo ke beech, Devanagari ank `g१.`, `g1:` colon roop.
- **QR scan text:** `URL: link`, `Scanned QR code:` prefix,
  title line ke beech link, chat-export roop
  (`[29/12/26, 7:35:16 AM] Kunal: link`,
  `29/12/2026, 7:35 am - Kunal: link`), `Forwarded` label,
  bracket + emoji ke saath QR text.
- **Bracket/wrapper aur:** nested `[[link]]`, `([link])`,
  CJK `【link】`, `《link》`, `〈link〉`, `‹link›`, German
  `„link“`, `「link」`, `『link』`, `(see link)`,
  `[link: link]`, HTML anchor `<a href="link">`, BBCode
  `[url]link[/url]` / `[url=link]`, WhatsApp `*_link_*`,
  code block, bracket mein band tukde.
- **Entity/escape/terminal:** HTML numeric entity
  (`&#35;`, `&#61;`, `&#x3d;`), named entity (`&num;`,
  `&nbsp;` aas-paas), JSON/JS escape (`\u0023`, `\x23`, `\/`),
  quoted-printable (`g=3D`, payload mein `=2D`/`=5F`),
  terminal ANSI rang code aur OSC8 hyperlink (asal URL rakha
  jaata hai, link-text payload se nahi chipakta).
- **Smart-dash autocorrect:** payload ka `-` en-dash/minus
  sign/nonbreaking hyphen ban jaye, ya `--` em-dash ban jaye,
  to asal hyphen wala jod ummeedvaar hai. `_` en-dash ban
  jaye to nahi khulta — woh andaza nahi lagaya jaata.
- **Chhupe nishan aur:** control akshar, combining grapheme
  joiner (U+034F), Arabic letter mark (U+061C), tag akshar
  (U+E0001), variation selector payload ke beech mein.

## Suraksha: kata/badla kabhi nahi khulta

Har safai ke baad ummeedvaar payload base64 + frame + CRC +
schema jaanch se hi khulta hai; ummeedvaar sirf wrapper/
separator/encoding hatate ya asal nishan wapas rakhte hain,
payload akshar kabhi andaze se nahi badalte. Entity/escape/
quoted-printable decode sirf ek parat, sirf ASCII — dohra
URL-encoded link ab bhi nahi khulta. Negative test pin hain:

- Har lambai par kata link — emoji aur bullet roop mein —
  kabhi nahi khulta; hyphen/QP/bracket/Hindi/QR roop mein
  kata bhi nahi; kata link ke baad doosre game ka tukda ya
  Hindi shabd jodkar bhi nahi.
- Badla akshar — emoji, bullet, entity, hyphen, smart-dash
  roop mein — kabhi nahi khulta. Chipka akela ank (`link1`)
  bhi nahi, emoji ke saath akshar gayab bhi nahi.
- Do link ek saath (emoji/bracket ke saath bhi) andaze se
  nahi khulte — `LANDING_DUPLICATE_GAME`, Hindi wajah.
  Khaali `g१.`/`g1:` bhi wajah bolkar invalid hai, chup edit
  nahi.
- Share nishan hi na ho (`#templates`, bina fragment wala
  URL) to aam editor landing waisi ki waisi hai.

## Seema

- Separator run 64 akshar tak, jod-ummeedvaar bandhe hain
  (32 tukde tak seedha jod, bullet-skip jod 64 tak;
  20,000 akshar se bade pehle tukde par sirf sakht token +
  poora jod) — isse zyada toota link wajah bolkar invalid
  rahega, galat game kabhi nahi.
- Payload ka `_` ya akshar case badal jaye to jaankari gayi
  maani jaati hai — andaza nahi, link nahi khulta.
- Address bar mein poora vaakya paste karne par browser
  search bana sakta hai — woh browser ka faisla hai, parse
  raasta yahan saaf hai, asal browser UNTESTED.
- Board/ledger/README numbers coordinator badlega — is
  task mein nahi badle.

## Test

`test/share-paste-more.test.mjs` — 11 test: emoji saath/beech,
line break beech (NEL/bullet/numbered/hyphen/QP), Hindi
vaakya, QR scan text, bracket/wrapper, entity/escape/
terminal/chhupe nishan, smart-dash, kata negative, badla
negative, do-link/khaali/editor landing, source pin. Saath
mein sambandhit purane share/landing/QR/remix/transfer test
chalaye — kul 226 pass, 0 fail.
