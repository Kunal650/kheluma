# Dialog Escape Aur — Wave 58 Task 354

> **Wave 59 sweep note:** neeche ka "poora suite coordinator
> integration par" integration se pehle ka hai — Wave 58
> integration ho gaya, current board `docs/BOARD.md` par hai.
> Purana record historical hai, real phone/screen-reader
> UNTESTED barkaraar.

Wave 57 mein QR dialog Tab trap + stacked card/QR Escape fix hua tha
(`docs/FOCUS-TRAP-WAVE57.md`). Is wave mein Escape ke baaki kinare:
stacked dialog, Escape bubble, opener gaya, koi focusable nahi,
card vs modal. Niyam wahi: ek Escape = ek dialog, upar wala pehle,
modal ke andar focus atke, zinda focus kheeche na jaaye, normal
behaviour/simHash barkarar, ank Latin, sankhya invent nahi.

**Honest state: pilot gate 0/10, users 0, revenue ₹0, real phone /
screen-reader UNTESTED.** Saboot Node unit test hai
(`test/dialog-escape-wave58.test.mjs`, 10 test, 10/10 pass; saath
mein Wave 56/57 focus, accessibility-audit, help-overlay,
open-card-language, hud, app, retrospective, input-shortcut aur
keyboard-editor test bhi chalaye, sab pass; poora suite coordinator
integration par chalega). Board/README/LEDGER/CHANGELOG/index/
strings/sw.js nahi chhue. Push/commit nahi kiya.
`src/help-overlay.js` bhi nahi chhua — woh sirf madad ka data hai,
dialog wala saara kaam `src/app.js` ke card mein hai.

## Jaanch ka natija: asal bug mile, fix hue (sab `src/app.js`)

| Kinara | Pehle (galat) | Ab |
|---|---|---|
| Focus card ke bahar (stacked ka bacha hua) | Card non-modal hai, focus Tab se bahar ja sakta hai; Escape handler sirf card dabbe par tha, to bahar focus par Escape card band hi nahi karta tha. QR modal band hone ke baad neeche bacha card bhi Escape se atka rehta tha | Doc par bhi Escape suna jaata hai: focus kahin bhi ho (toolbar/body/zoom) Escape khula card band karta hai. Zinda bahar wala focus kheeche nahi jaata; focus body par gira ho to opener par wapas. Kuch khula na ho to Escape roka nahi jaata |
| Escape dabaye rakho (repeat) | Pehla Escape upar wala dialog band karke focus dusre dialog par bhejta tha, dabaye rakhe Escape ke repeat us dusre ko bhi band kar dete the — ek press, do dialog | Repeat Escape koi dialog band nahi karta aur roka jaata hai taaki bubble hokar QR handler bhi use na band kar de. Dusre dialog ke liye taaza Escape chahiye. Dono disha pin hai (card pehle, QR pehle, akela card) |
| Card vs modal, band button disabled | QR modal khula ho aur uska band button disabled ho to band card ka focus opener (modal ke bahar) par chala jaata tha — trap tootta tha | Modal khula ho to focus modal ke andar hi: band button kaam ka ho to wahi, warna overlay khud `tabindex=-1` se. Opener par kabhi nahi. Agla Escape QR band karke opener zoom par |
| Opener gaya/disabled/chhupa/throw | Band card gaye hue opener ko focus karne ki koshish chhod deta tha, disabled/chhupe opener par focus body par girta tha, focus throw kare to bhi wahi | Opener kaam ka na ho (DOM se gaya, disabled, chhupa, ya focus throw kare) to focus canvas par jaata hai, body par nahi. Opener sahi ho to wahi purana vyavhaar |
| Koi focusable nahi (card) | Card mein dismiss gayab/disabled ho to khulte samay focus opener par atka rehta tha, keyboard user card tak pahunche hi nahi | Koi focusable na ho to card dabba khud `tabindex=-1` se focus leta hai (QR overlay wala Wave 57 niyam). Dismiss khulne ke baad disabled/DOM se gaya ho to bhi doc Escape band karke opener par le jaata hai |

## Baaki jaanch: sahi nikli / niyam pin hai

| Kinara | Haal |
|---|---|
| Normal behaviour | 180 tick mila-jula run hash `32c708e1` Wave 48–57 pin ke barabar |
| Stacked ek Escape ek dialog | Card ke upar QR: pehla Escape sirf QR band, card bacha, dusra Escape card band. Focus card dismiss par ho to Escape sirf card band, QR khula, focus modal band button par, agla Escape QR band (Wave 57 vyavhaar barkarar) |
| Escape bubble | Card handler pehle chale to wahi event doc tak bubble hota hai; doc handler `defaultPrevented`/band card dekh kar dobara nahi sambhaalta. Pehle se sambhaala gaya Escape (defaultPrevented) card band nahi karta |
| Modifier/composing | Ctrl/Meta/Alt+Escape, IME composing (`isComposing`, keyCode 229) wala Escape card band nahi karta, roka bhi nahi jaata. Shift+Escape saada Escape jaisa band karta hai (`src/input.js` niyam: sirf ctrl/meta/alt shortcut hain) |
| Typing dabba | Focus input/select/textarea/contentEditable mein ho to Escape usi dabbe ka hai (dropdown/composition), card band nahi hota, roka bhi nahi jaata. Dabbe se bahar aate hi Escape phir card band karta hai |
| Card ke upar card | Ek hi card jagah hai: naya card (validate) purane (help) ki jagah leta hai, Escape band kare to purana wapas nahi aata, focus naye opener par, dusra Escape azaad |
| Card non-modal | Card mein Tab trap nahi hai, Tab roka nahi jaata (jaan-bujh kar, Wave 57 seema). Trap sirf QR overlay (`aria-modal=true`) ka hai |

## Seema / note

- Madad wala `<details>` (`#help-details`, andar `#help-overlay`
  data) non-modal disclosure hai: Escape use band nahi karta,
  summary dabakar band hota hai. Ye jaan-bujh kar chhoda hai —
  woh dialog nahi hai, aur `index.html` is task ke scope se bahar
  tha. Keyboard wala `?` help card dialog hai, uspar upar wale
  saare Escape niyam lagte hain.
- Typing dabbe mein focus ho to card Escape se band nahi hoga;
  pehle dabbe se bahar aana hoga. Ye dropdown/composition ke
  Escape ko bachane ke liye hai.
- Repeat rokne ka niyam doc handler ke registration order par
  hai: app ka handler boot par lagta hai, QR handler share ke
  samay baad mein — asal app mein hamesha yahi order hai, test
  mein bhi yahi pin hai.
- Export player ka card (`src/exporter.js`) is wave mein nahi
  chhua; uska Escape wahi purana hai.
- Asal phone/browser par doc-level Escape, repeat rokna, card
  dabbe ka `tabindex=-1` focus aur overlay focus fallback
  **UNTESTED** hai; jaanch Node fake-DOM test hai (event object
  card se doc tak ek hi jaata hai, asal browser jaisa).
  Screen-reader (TalkBack/VoiceOver/NVDA) bhi UNTESTED.

## Chhue gaye file

- `src/app.js` — doc-level card Escape (modal/typing/composing/
  modifier/repeat guard), opener gaya/disabled/chhupa/throw par
  canvas fallback, modal band button kaam ka na ho to overlay
  focus, koi focusable na ho to card dabba focus
- `test/dialog-escape-wave58.test.mjs` — naya, 10 test
- `docs/DIALOG-ESCAPE-WAVE58.md` — ye doc
