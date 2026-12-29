# Focus Trap Aur — Wave 57 Task 349

> **Wave 59 sweep note:** neeche ka Escape vyavhaar aur
> "poora suite coordinator par" integration se pehle ke hain.
> Wave 58 Task 354 mein focus-bahar/repeat/modal-trap Escape
> kinare band hue (`docs/DIALOG-ESCAPE-WAVE58.md`). Purana
> record historical hai, real phone/screen-reader UNTESTED
> barkaraar.

Wave 56 mein QR dialog Tab trap + card focus fix hua tha
(`docs/INPUT-FOCUS-WAVE56.md`). Is wave mein trap ke baaki kinare:
Shift+Tab ulta chakkar, trap mein sirf ek focusable, koi focusable
nahi, dialog band hone par focus opener par wapas, Escape band kare,
do dialog ek ke upar ek (upar wala trap), bhasha badalne par focus
na mare. Niyam wahi: modal ke andar focus atke, bahar ka focus
kheecha na jaaye, ek Escape se ek hi dialog band ho, normal
behaviour/simHash barkarar, ank Latin, sankhya invent nahi.

**Honest state: pilot gate 0/10, users 0, revenue ₹0, real phone /
screen-reader UNTESTED.** Saboot Node unit test hai
(`test/focus-trap-wave57.test.mjs`, 8 test, 8/8 pass; sirf apni test
chalayi, poora suite coordinator integration par chalega).
Board/README/LEDGER/CHANGELOG/index/strings/sw.js nahi chhue.
Push/commit nahi kiya.

## Jaanch ka natija: asal bug mile, fix hue

| Kinara | Pehle (galat) | Ab |
|---|---|---|
| Do QR dialog ek ke upar ek (`src/qr.js`) | Har dialog ka apna doc handler tha: Escape dono band kar deta tha, aur Tab wire-order se neeche wale dialog par ja sakta tha (khulne ka order ulta ho to) | Khule dialog ka stack; Tab/Shift+Tab trap aur Escape sirf upar wale ka. Upar wala band ho to neeche wala phir trap karta hai, focus uske opener par wapas. Ek hi keydown event do handler sambhaale nahi (handled nishaan + preventDefault) |
| Koi focusable nahi (`src/qr.js`) | Band button gayab/disabled/DOM se gaya/focus throw kare to focus modal ke bahar (zoom par) atka rehta tha, aur Tab roka jaata tha — keyboard user na andar ja sakta tha, na bahar | Focus overlay khud leta hai (`tabindex=-1` programmatic), Tab/Shift+Tab wahi atke; band button baad mein enable ho to agla Tab usi par. Escape band karke opener par wapas |
| Neeche wale card ka Escape (`src/qr.js`) | Card focus mein Escape dabao to card band hota aur wahi event bubble hokar QR modal bhi band kar deta tha — ek Escape, do dialog | Jo Escape pehle sambhaala ja chuka ho (`defaultPrevented`) use QR dobara nahi sambhaalta; agla Escape QR band karta hai |
| Card QR modal ke upar/neeche (`src/app.js`) | QR modal khula ho to naya card (validate/signboard/help) focus modal se bahar dismiss par kheech leta tha; band card focus opener (modal ke bahar) par bhejta tha | Modal khula ho to card dikhta hai par focus modal mein hi rehta hai; band card ka focus modal ke band button par jaata hai, opener par nahi |
| Opener DOM se gaya (`src/qr.js`) | Band hone par gaye hue zoom button ko focus karne ki koshish hoti thi | `isConnected === false` ho to koshish nahi, throw nahi (browser focus body par gira deta hai); card wala purana niyam jaisa |

## Baaki jaanch: sahi nikli, test mein pin hai

| Kinara | Haal |
|---|---|
| Normal behaviour | 180 tick mila-jula run hash `32c708e1` Wave48–56 pin ke barabar |
| Sirf ek focusable | Tab aur Shift+Tab dono chakkar band button par hi atke (5-5 chakkar); focus body/text dabbe mein chala jaaye to dono disha ke Tab use trap ke andar wapas kheeche |
| Band hone ke raaste | Band button click, backdrop click (andar click nahi), Escape — teeno band karke focus opener zoom par, `aria-expanded` sync. Band haal mein Tab/Shift+Tab/Escape kuch nahi rokte, focus nahi kheechte. Do baar open ke baad ek Escape kaafi, trap bacha nahi. Bahar se `hidden=false` karke khola dialog bhi trap karta hai; upar wala bahar se chhup jaaye to neeche wala trap phir chalta hai |
| App stacked (card + QR) | Card ke upar QR khule to Shift+Tab modal mein atke, validate card focus na churaaye, card Escape sirf card band kare (focus modal band button par), agla Escape QR band karke zoom par. QR ke neeche card khule to Escape sirf QR band kare, card bacha rahe, Tab azaad ho jaaye |
| Bhasha badlaav | Card dismiss focus par ho to bhasha badalne par naya dismiss focus leta hai (hi/en/hinglish chakkar), band par opener canvas par wapas. QR modal khula ho to bhasha badalne par band button node/focus bachta hai, modal band nahi hota, trap chalta rehta hai, Escape opener par wapas |

## Seema / note

- Card (`role=dialog`, aria-modal nahi) jaan-bujh kar modal nahi hai:
  usmein Tab trap nahi hai, Tab se aage badh sakte ho. Trap sirf QR
  overlay (`aria-modal=true`) ka hai. Export player ka card bhi
  non-modal hai, is wave mein exporter nahi chhua.
- QR overlay ka text/aria-label `index.html` mein sthir Hindi hai;
  bhasha badalne par woh nahi badalta (index is task ke scope se
  bahar tha) — par focus/trap nahi marta, ye test mein pin hai.
- Focus card dismiss par ho aur QR modal upar khula ho, tab Escape
  card band karta hai (jahan focus hai wahi dialog), QR ke liye agla
  Escape. Ek Escape = ek dialog, ye niyam rakha.
- Do QR dialog asal app mein ek hi overlay hai; stack wala fix
  `wireShareQrZoom` ke dobara istemaal/aage ke dialog ke liye hai,
  aur card+QR wala asal stacked haal app test mein pin hai.
- Asal phone/browser par modal Tab trap, overlay `tabindex=-1`
  focus aur stacked Escape ka vyavhaar **UNTESTED** hai; jaanch Node
  fake-DOM test hai (event object saare handler ko ek hi jaata hai,
  asal browser jaisa). Screen-reader (TalkBack/VoiceOver/NVDA) bhi
  UNTESTED.

## Chhue gaye file

- `src/qr.js` — open-dialog stack (sirf upar wala trap/Escape),
  koi-focusable-nahi par overlay focus fallback, handled Escape
  dobara nahi, gaye opener ko focus nahi
- `src/app.js` — QR modal khula ho to card focus na churaaye, band
  card ka focus modal band button par
- `test/focus-trap-wave57.test.mjs` — naya, 8 test
- `docs/FOCUS-TRAP-WAVE57.md` — ye doc
