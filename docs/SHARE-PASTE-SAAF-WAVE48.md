# Share Paste Saaf Aur — Wave 48 (Task 302)

Wave 47 (`docs/SHARE-LANDING-WAVE47.md`, Task 296) ne chipka
`./)`, wrap space/newline, `%20`/`%0A`/`%2D`/`%5F` aur
haath-type `G=`/`G1.` saaf kiya tha. Is task mein aur asal
paste-bigad roop probe se jaanche — pehle probe mein ye sab
poora sahi link hote hue bhi invalid/edit khol rahe the, ab
sab khulte hain. Safai `src/share.js` mein hai
(`normalizeSharePaste`, nishan/token dhoondhna, ummeedvaar
roop) aur landing (`src/landing.js`) wahi raasta leti hai.

**Sach:** real phone aur real screen-reader (TalkBack /
VoiceOver / NVDA) par **UNTESTED** hai. Asal WhatsApp/
Telegram/browser mein vaakya paste karne par address bar
kya karta hai (search bana deta hai ya hash rakhta hai), ye
bhi UNTESTED hai — yahan parse/decode ka vyavhaar bandha
hai. Pilot gate 0/10, users 0, revenue ₹0.

## Ab khulne wale roop

- **Chat ke vaakya mein chipka link:** aas-paas ke shabd,
  Hindi vaakya, emoji (👉 link 👈), newline, `> ` quote,
  bare `g1....` payload shabd ke beech, `%20` wale shabd
  (browser hash roop), `+shabd` / `/shabd` separator.
  Wrap se toota link aur baad mein shabd dono saath hon to
  tukde judkar khulta hai, shabd payload mein nahi ghuste;
  email-quote wrap (`> tukda` agli line) bhi.
- **Wrapper mein band link:** `<link>`, `"link"`, `'link'`,
  smart quote, `«link»`, markdown `[naam](link)`, `(link)`,
  `[link]`, `{link}`, WhatsApp `*link*` bold, `_link_`
  italic, `__link__`, `~link~`, backtick, dono taraf emoji.
- **Aakhir mein chipke nishan:** `, ; : ! ? ' " ] } ) > . ...`
  `…` danda `।`, emoji, `/`, `*`, `~`, backtick, `|`, `\`.
  `;lang=en` aur `?utm_source=...` param hissa `&utm=` ki
  tarah alag ho jaata hai — **Wave 47 ka pin badla** (pehle
  ye invalid the; payload CRC se jaancha jaata hai, isliye
  kholna surakshit hai, aur chipka `;`/`?` vaakya mein aam
  hai). `&amp;lang=` HTML entity bhi.
- **Beech ke chhupe nishan:** zero-width space/non-joiner/
  joiner, BOM, soft hyphen, direction mark/embedding/
  isolate, NBSP — payload ke beech, `g=` ke beech, shuru
  mein, sab saaf.
- **URL-encoded roop:** poora `encodeURIComponent` link,
  `%23g%3D`, `g%3Dg1%2E`, payload akshar `%41` roop mein,
  standard base64 `+`/`/` roop, chipki `==` padding.
- **Scheme/host ke roop:** http/https/www bina, sirf host +
  hash, bada scheme/host, bada-chhota `G=`/`G1.`, `#` se
  pehle/baad space, `=` ke aas-paas space, `g1 .`, `?g=`
  aur path `g=` roop, `#/g=` aur `#/play#g=`, fullwidth
  akshar (poora link bhi, IME se), `g1。` Japanese dot.
  `?g=` khaali kata link ab chupchaap edit nahi kholta —
  `SHARE_EMPTY` Hindi wajah bolta hai.

## Suraksha: kata/badla kabhi nahi khulta

Har safai ke baad ummeedvaar payload base64 + frame + CRC +
schema jaanch se hi khulta hai; ummeedvaar sirf wrapper/
shabd/encoding hatate hain, payload akshar kabhi nahi
badalte. Negative test pin hain:

- Har lambai par kata link — shabd, italic, angle wrapper
  teeno mein — kabhi nahi khulta; kata link ke baad shabd
  jodkar bhi nahi; beech ka tukda gayab ya tukde ulte kram
  mein bhi nahi.
- Sample par badla akshar — shabd, zero-width, encoded,
  italic roop mein — kabhi nahi khulta. Chipka akshar/ank
  (`linkA`, `link7`) bhi nahi. Payload ka case ulta
  (caps-lock) nahi khulta — woh jaankari gayi, andaza nahi.
- Do link ek saath (wahi ya alag) andaze se nahi khulte —
  `LANDING_DUPLICATE_GAME`, Hindi wajah: "लिंक में दो गेम
  घुस गए हैं — एक गेम वाला साफ़ लिंक माँगो।"
- Dohra URL-encoded link nahi khulta, par share-jaisa
  maankar Hindi wajah ke saath invalid hai, chup edit nahi.
  `%3Cscript%3E` wala payload bhi kabhi nahi khulta.
- Share nishan hi na ho (`#templates`, bina fragment wala
  URL) to aam editor landing waisi ki waisi hai.

## Seema

- Address bar mein poora vaakya paste karne par browser
  search bana sakta hai — woh browser ka faisla hai, parse
  raasta yahan saaf hai, asal browser UNTESTED.
- Wrap-jod ki koshish bandhi hai (32 tukde tak ek-ek karke,
  128 tak poora jod; 20,000 akshar se bade payload par
  sirf sakht token + poora jod) — isse zyada toota link
  wajah bolkar invalid rahega, galat game kabhi nahi.
- Aakhir ke wrapper `_ - / +` 2 akshar tak hat-te hain
  (italic/bold); usse zyada chipka ho to invalid.
- Board/ledger/README numbers coordinator badlega — is
  task mein nahi badle.

## Test

`test/share-paste-saaf-wave48.test.mjs` — 10 test: vaakya
mein chipka link, wrapper, aakhir ke nishan, chhupe nishan,
URL-encoded, scheme/`#` roop, kata negative, badla
negative, do-link/khaali Hindi wajah, source pin. Saath
mein sambandhit purane share/landing/QR test chalaye —
kul 154 pass (Wave 47 ke do pin Task 302 ke hisaab se
update hue: `;`/`?` param ab khulta hai, source pin naya).
