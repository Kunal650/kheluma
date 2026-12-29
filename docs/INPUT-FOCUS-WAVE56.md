# Input Focus Aur — Wave 56 Task 344

> **Wave 57 sweep note:** neeche pin note wale dono fail
> integration se pehle ke hain — Wave 56 integration par
> help-card test ka pin naye focus vyavhaar se mel khaata
> hai aur export shrink headroom lock bhi phir pass hai
> (pin nahi badhaya); current naap `docs/PERF-GATE.md`
> mein hai. Seema aur real phone/screen-reader UNTESTED
> barkaraar hai. Ye doc us samay ka record hai.

Wave 55 mein input shortcut pointerup/IME/getter/focus-hold fix hua
tha, Wave 53–54 mein holder/blur. Is wave mein focus kinare: text
dabbe mein typing, button focus par Space/Enter hold, focus kho
jaane par daba, card/dialog khulne-band hone par focus wapas, bhasha
badalne par focus node, keyboard editor cursor focus, touch+keyboard
ek saath, export ke andar focus. Niyam wahi: kharab input se daba
atke nahi, focus churaaya/kheecha na jaaye, normal input ka
simHash/behaviour barkarar, ank Latin, sankhya invent nahi.

**Honest state: pilot gate 0/10, users 0, revenue ₹0, real phone /
screen-reader UNTESTED.** Saboot Node unit test hai
(`test/input-focus-wave56.test.mjs`, 13 test, 13/13 pass; saath mein
input + input-holder-wave53 + input-blur-wave54 +
input-shortcut-wave55 + touch + touch-audit-wave28 +
wave8-touch-hinglish + editor-keys + open-card-language +
open-card-language-more + share-qr-small-screen + qr + app +
gameplay kul 163 mein 162 pass, 1 fail — neeche pin note mein;
exporter + export-play-sim + export-regression + export-shrink +
export-shrink-wave54 + export-shrink-wave55 + a11y +
accessibility-audit + card-lang-attribute-wave38 kul 73 mein 72
pass, 1 fail — woh bhi pin note mein). Board/ledger/README numbers
is task mein nahi chhue — coordinator integrate karega. Push/commit
nahi kiya.

## Jaanch ka natija: asal bug mile, fix hue

| Kinara | Pehle (galat) | Ab |
|---|---|---|
| Touch button par Space+Enter ek saath (`src/touch.js`) | Dono ek saajha kbd token tha: Space chhodo to Enter daba hone par bhi hold kat jaata tha (repeat aane tak flicker) | Space/Enter/NumpadEnter alag holder; blur teeno chhodta hai, pointer holder bacha rehta hai. Modifier (Ctrl) keyup ab preventDefault bhi nahi karta, release karta hai |
| ARIA text/slider dabba (`src/input.js`, `src/editor-keys.js`) | `role=textbox/searchbox/spinbutton/combobox/listbox/slider` par WASD/Space/Arrow game chalata aur preventDefault typing rokta tha (Wave55 seema thi; app mein aisa element ab bhi nahi, guard aage ke liye) | Role dabba bhi form control hai: na game, na preventDefault. Editor-keys mein kharab target getter par throw bhi nahi |
| Card khulne par focus chori (`src/app.js`) | Signboard/rule card text dabbe mein type karte waqt khule to focus dismiss par chura leta tha — agli Space/Enter card band kar deti, typing marti | Text dabba (INPUT/TEXTAREA/SELECT/contentEditable) mein focus ho to card dikhta hai par focus wahi rehta hai; Tab se dismiss milta hai |
| Card band hone par focus yank (`src/app.js`) | Focus card se bahar kahin aur (text dabba, lang select, mode button) ja chuka ho tab bhi band hone par opener par kheech leta tha | Sirf focus card ke andar ya body par ho (marne wala hai) tabhi opener par wapas; kahin aur ka focus bacha rehta hai |
| Validate opener bhoolna (`src/app.js`) | Jaanch ke waqt validate button disabled hota hai; focused button disable hote hi browser focus body par gira deta hai, isliye card opener yaad nahi kar paata tha aur band par focus body par atka rehta tha | Validate card ka opener wahi button pakka yaad rakhta hai; band par focus validate par wapas |
| Bhasha badalne par touch focus (`src/app.js`) | Touch button par focus ho to `innerHTML` badalne se node mar kar focus body par gir jaata tha | Wahi action ke naye touch button par focus wapas; daba hold unbind se chhootta hai, atka nahi, naya button Space se chalta hai. Lang select par focus ho to wahi rehta hai (node bachta hai), khula card pehle se focus bachaata tha |
| QR dialog focus (`src/qr.js`) | `aria-modal=true` hote hue Tab overlay se bahar chala jaata tha; Escape focus kahin aur (text dabba) ho to bhi zoom button par kheech leta tha | Khula ho to Tab/Shift+Tab band button par hi rakhta hai (andar ek hi focusable hai); band par focus sirf overlay ke andar/body par ho tabhi zoom par wapas |
| Export card focus (`src/exporter.js`) | Exported player mein signboard card khulne par focus kahin nahi jaata tha, Escape band nahi karta tha — keyboard user ko Tab dhundhna padta tha | App jaisa: khulne par dismiss par focus, Escape band, band par opener par wapas; volume slider/text dabbe mein focus ho to na churaaye, na kheeche |

## Baaki jaanch: sahi nikli, test mein pin hai

| Kinara | Haal |
|---|---|
| Normal behaviour | 180 tick mila-jula run (enemy + platform + timer + jump) hash `32c708e1` Wave48–55 pin ke barabar |
| Text dabba | INPUT text/range/checkbox, TEXTAREA, SELECT, contentEditable (andar ka span samet): WASD/Space/Arrow na game, na preventDefault. Dabi key ka keyup dabbe mein release kare; dabbe mein dabakar focus bahar le jaao to repeat holder lagaye |
| Button/link focus | BUTTON/A/SUMMARY par Space click hai kood nahi, preventDefault nahi; Arrow game chalata hai. Canvas focus par saari game keys |
| Focus kho jaana | Touch button Space hold par Tab (blur) hold chhodta hai, keyup doosre button par hold nahi lagata. Window blur keyboard+touch dono chhodta hai; pagehide/tab chhupna bhi; focus wapas aane par purana daba khud nahi lagta |
| Touch+keyboard saajha | Game key + touch pointer + button-Space teen holder: ek-ek chhode baaki bache; button blur par pointer holder bacha |
| Editor cursor | Canvas focus par WASD/arrow cursor, Space paint; text dabbe/role=textbox par kuch nahi, preventDefault nahi; button par Space/Enter paint nahi (click hai). Help card (`?`) band par focus canvas par wapas |
| Export player | Asal exported script boot karke signboard tak chalaya: dismiss focus, Escape band, opener wapas, slider focus bacha — src jaisa vyavhaar (fake-DOM probe) |

## Pin note (coordinator ke liye)

- `test/open-card-language-more.test.mjs` ka help-card test Escape
  ke baad focus canvas par maangta hai, par us pal focus lang select
  par hai (tez `setLang` chakkar ke baad). Asal browser mein Escape
  card tak pahunchta hi tab hai jab focus card ke andar ho; focus
  kahin aur ho to band hone par yank na karna naya sahi vyavhaar
  hai. Pin badalna hai: ya Escape se pehle dismiss focus karo, ya
  ummeed lang select rakho. Is task ke scope mein woh file nahi
  chhui; upar ke 163 mein ekmatra fail yahi hai.
- Export size: is run mein sabse bada export (pahadi-rasta)
  97,364 B hai — 106 KiB pin se neeche, par
  `test/export-shrink-wave55.test.mjs` ka sakht "12 KiB+ headroom"
  pin ab fail hai (headroom lagbhag 11,180 B). Parallel Wave56
  kaam se ank badal raha hai; pin nahi badhaya, integration par
  shrink/headroom coordinator dekhe. Upar ke 73 mein ekmatra fail
  yahi hai, vyavhaar ka fail nahi.

## Seema / note

- Bhasha badalne par template/rule/project list jaise doosre
  re-render hisso ke andar focus ho to node ab bhi mar sakta hai;
  asal UI mein bhasha badalte waqt focus lang select par hota hai,
  isliye is wave mein touch button + khula card (game se juda focus)
  hi theek kiya. Programmatic bhasha badlaav par list-focus bachaana
  alag kaam hai.
- Card text dabbe ke focus ke saath khule to Escape card tak nahi
  pahunchta (focus dabbe mein hai); dismiss Tab/click se band hota
  hai. Typing bachaana isse zyada zaroori rakha.
- Shadow-DOM ke andar ka text dabba ab bhi guard se bahar hai
  (event target host element dikhta hai); app/export mein shadow
  DOM hai hi nahi.
- Keyboard `detach()` daba hua maan waisa hi chhodta hai (purana
  pin, Wave53–55 note barkarar); app/exporter keyboard detach karte
  hi nahi.
- Asal phone/browser par disabled-button focus-girna, modal Tab
  trap aur touch-button Space+Enter ka vyavhaar **UNTESTED** hai;
  jaanch Node test hai, export jaanch fake-DOM probe boot hai.
  Screen-reader (TalkBack/VoiceOver/NVDA) bhi UNTESTED.

## Chhue gaye file

- `src/touch.js` — Space/Enter/NumpadEnter alag kbd holder,
  modifier keyup par preventDefault nahi
- `src/input.js` — ARIA role text/slider dabba form guard mein
- `src/editor-keys.js` — wahi role guard + kharab target getter guard
- `src/app.js` — card focus chori/yank fix, validate opener,
  bhasha par touch focus wapas
- `src/qr.js` — QR modal Tab trap, band par focus yank nahi
- `src/exporter.js` — export card dismiss focus + Escape + opener
  wapas (slider/text focus bacha kar)
- `test/input-focus-wave56.test.mjs` — naya, 13 test
- `docs/INPUT-FOCUS-WAVE56.md` — ye doc
