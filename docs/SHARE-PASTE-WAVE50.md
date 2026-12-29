# Share Paste Aur Roop — Wave 50 (Task 312)

> **Wave 51 sweep note:** neeche seema mein likha "size pin
> merge par dobara naapna hoga" integration se pehle ki haalat
> hai — Wave 50 integration par size dobara naapa gaya,
> current naap `docs/PERF-GATE.md` ke Wave 50 re-naap mein hai
> (pin/cap nahi badhaya). Ye doc us samay ka record hai. Real
> phone/browser ab bhi UNTESTED hai.

Wave 48/49 (`docs/SHARE-PASTE-SAAF-WAVE48.md`,
`docs/SHARE-PASTE-WAVE49.md`) ne vaakya mein chipka link,
wrapper, emoji, line-break, Hindi vaakya, QR text, entity/
escape aur smart-dash roop saaf kiye the. Is task mein asal
chat ke aur roop probe se jaanche (164 roop) — Telegram/
Discord formatting, Hindi viram chihn, parentheses ke
andar, shortener jaisa dikhne wala par asal link, line ke
beech toota link, tab/nbsp, Devanagari ank chipke, QR
scanner prefix aur, do link ek sahi ek kata. Probe mein
151 roop khule; band rahe kata/badla negative roop, do
alag sahi game, aur circled-ank marker (neeche seema).
Safai `src/share.js` mein hai (`tryShareMarker`,
`hindiDigitText`, `bareShareLike`) aur landing
(`src/landing.js`) duplicate raaste par bhi wahi CRC
faisla leti hai.

**Sach:** real phone aur real screen-reader (TalkBack /
VoiceOver / NVDA) par **UNTESTED** hai. Asal WhatsApp/
Telegram/Discord/QR-scanner app mein ye roop paste/scan
karne par kya hota hai, ye bhi UNTESTED hai — yahan
parse/decode ka vyavhaar bandha hai. Pilot gate 0/10,
users 0, revenue ₹0.

## Jaanche gaye roop jo khulte hain

- **Telegram/Discord formatting:** `**url**` bold,
  `__url__` underline, `~~url~~` strike, `||url||`
  spoiler, masked link `[naam](url)`, `[naam](<url>)`,
  title wala masked link, `> url` / `>>> url` quote,
  inline code, mention/timestamp ke saath, link-preview
  title+url+desc. Share-wrapper bhi: Telegram
  `t.me/share/url?url=...`, WhatsApp `api.whatsapp.com/
  send?text=...` / `wa.me/?text=...`, Slack
  `<url|naam>`, markdown reference/footnote, LaTeX
  `\url{}` / `\href{}{}`.
- **Hindi viram chihn:** danda `।` aur double-danda `॥`
  dono taraf, `url!।`, `url?।`, `url,।`, `url॰`,
  quote+danda, em-dash `—url—`, danda tukdo ke beech.
- **Parentheses ke andar:** `(url)`, `((url))`,
  `(khelo: url)`, `(url khelo)`, `(url).`, `(url.)`,
  unmatched/mismatched bracket, fullwidth `（url）`,
  parentheses mein band tukde.
- **Shortener jaisa par asal:** `bit.ly/...#g=g1....`,
  `t.co/...#g=...`, bina scheme `tinyurl.com/...#g=...`,
  short path mein `g1....` payload, `?g=` query,
  `fbclid`/utm hash se pehle, Google/Facebook/YouTube
  redirect wrapper, Outlook safelinks, Chrome navigate,
  Android intent URI, LAN IP/port/userinfo host,
  backslash URL, hashbang `#!g=`, double hash `##g=`.
- **Tab/nbsp:** tab dono taraf aur tukdo/marker ke beech,
  NBSP/narrow-NBSP/thin/em/figure space tukdo ke beech,
  CSV/TSV cell, JSON object, XML `<link>`, YAML, env var,
  shell export.
- **QR scanner prefix aur:** `QR Code:`, chipka
  `QRCode:`/`URL:`, `Result:`, `Content:`, `Raw value:`,
  `Barcode:`, `Scanned:`, `Type: URL` + `Content:` do
  line, `Format: QR_CODE` + `Raw value:`, Hindi
  `क्यूआर कोड:` / `स्कैन किया:`, scanner timestamp line,
  `qr-code://` wrapper, Lens title line.
- **Devanagari ank chipke:** `१२३url`, `url१२३`, bare
  payload dono taraf ank, `१.` / `(१)` numbering, ank
  tukdo ke beech, circled/superscript/Arabic-Indic ank
  baad mein.

## Probe mein mile asal bug aur fix

- **Do link, ek sahi ek kata:** pehle do nishan hote hi
  duplicate error aata tha, chahe ek link kata/badla ho
  ya wahi link do baar ho (markdown `[url](url)`, HTML
  anchor text=url, QR parsed+raw). Ab faisla CRC karta
  hai: ek hi sahi game sabit ho to wahi khulta hai; do
  **alag** sahi game hon to ab bhi andaza nahi,
  `LANDING_DUPLICATE_GAME` Hindi wajah ("लिंक में दो गेम
  घुस गए हैं — एक गेम वाला साफ़ लिंक माँगो।"). Ye Wave
  47/48 ka duplicate pin badla hai — kata/badla payload
  kabhi nahi khulta, woh pin barkarar hai. Nishan budget
  bandha hai (8 tak); usse zyada hon to duplicate wajah.
- **Toote tukdo ke beech English/Roman shabd:** Hindi
  shabd separator ban jaata tha, par `tukda khelo tukda`,
  shabd-line, `(part 2)`, `...more`, username line
  (`Kunal: baaki ye raha`) tukdo ke beech aaye to link
  nahi khulta tha. Ab ek junk tukda, ya 2–4 chhote
  shabd-tukdo ka run chhodkar jod ummeedvaar hai
  (bullet/numbered tukda ismein shaamil hai). Jod budget
  bandha hai (payload lambai ke hisaab se), har jod CRC
  jaanchta hai.
- **Payload ka ank Hindi ank ban jaye:** saare ya kuch
  ank Devanagari (`१२३`) ya Arabic-Indic (`١٢٣`) ban
  jayein to pehle link nahi khulta tha. Ab separator ke
  ank ASCII karke jod ummeedvaar hai (smart-dash jaisa
  niyam); chipke extra ank hon to bina-ank wala jod
  pehle khul jaata hai. Circled ank marker `g①.` ab bhi
  nahi khulta — woh jaankari gayi maani jaati hai.
- **Roman shabd link se chipak jaye:** `urlkhelo`,
  `khelog1....` (bare payload shabd se chipka),
  `g1....khelo` pehle nahi khulte the. Ab aakhir ka
  3–12 akshar ka chhota shabd (lowercase ya Capitalized)
  hata kar jod, aur bare payload se pehle Roman shabd
  chipka ho to nishan dhoondhkar jod, dono ummeedvaar
  hain — asal seema CRC tay karta hai. Ek-do akshar,
  ank, all-caps, ya shabd+ank chipka ab bhi nahi khulta;
  chipka akshar + alag shabd (`urlA khelo`) bhi nahi
  (Wave 48 pin), aur dohra URL-encoded link bare raaste
  se bhi kabhi nahi khulta.

## Suraksha: kata/badla kabhi nahi khulta

Har safai ke baad ummeedvaar payload base64 + frame + CRC +
schema jaanch se hi khulta hai; ummeedvaar sirf wrapper/
separator/junk-shabd hatate ya asal ank wapas rakhte hain,
payload akshar kabhi andaze se nahi badalte. Negative
test pin hain:

- Har kuch lambai par kata link — bold, danda, paren,
  QR prefix, shabd-junk toota, chipka shabd, bare chipka
  roop mein — kabhi nahi khulta. Kata tukda + doosre
  game ka tukda shabd-junk ke saath bhi nahi.
- Badla akshar — spoiler, shabd-junk toota, Hindi-ank
  roop mein — kabhi nahi khulta. Kata+kata bhi nahi.
- Do alag sahi game andaze se nahi khulte, Hindi wajah
  ke saath invalid hain. Share nishan hi na ho
  (`#templates`, `king1.abc`, bina fragment wala URL)
  to aam editor landing waisi ki waisi hai; kata bare
  chipka link chup edit nahi kholta, wajah bolta hai.

## Seema

- Jod-ummeedvaar bandhe hain: tukde 32 tak seedha jod,
  junk-run 2–4 chhote tukde, skip-jod budget payload
  lambai ke hisaab se, nishan 8 tak, chipka shabd
  3–12 akshar. Isse zyada toota link wajah bolkar
  invalid rahega, galat game kabhi nahi.
- Payload ka case ulta ho jaye, `_` en-dash ban jaye,
  ya marker circled ank `g①.` ban jaye to jaankari gayi
  maani jaati hai — andaza nahi, link nahi khulta.
- Address bar mein poora vaakya paste karne par browser
  search bana sakta hai — woh browser ka faisla hai,
  parse raasta yahan saaf hai, asal browser UNTESTED.
- Board/ledger/README numbers coordinator badlega — is
  task mein nahi badle. `src/share.js` bada hua hai,
  size pin merge par dobara naapna hoga.

## Test

`test/share-paste-wave50.test.mjs` — Telegram/Discord,
Hindi viram + parentheses, shortener-jaisa asal link,
toota link shabd-junk ke saath, tab/nbsp, Devanagari ank,
QR prefix aur, do link sahi+kata, Roman chipka, kata/
badla negative, editor landing + source pin. Wave 47/48
aur landing ke duplicate pin Task 312 ke hisaab se update
hue (wahi game do baar ab khulta hai, do alag sahi ab bhi
duplicate).
