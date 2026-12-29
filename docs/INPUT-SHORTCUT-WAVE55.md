# Input Shortcut Aur — Wave 55 Task 339

> **Wave 57 sweep note:** focus ke aur kinare Wave 56
> Task 344 mein band hue (`docs/INPUT-FOCUS-WAVE56.md`):
> Space/Enter alag holder, ARIA role dabba form guard
> mein (neeche wali role seema ab nahi hai), card focus
> chori/yank, QR Tab trap, export card focus. Neeche pin
> note wala touch listener pin integration par update ho
> gaya hai, aur export naap bhi integration se pehle ka
> hai — current naap `docs/PERF-GATE.md` mein hai. Detach
> seema aur real phone/browser UNTESTED barkaraar hai.
> Ye doc us samay ka record hai.

Wave 54 mein pagehide, Ctrl/Meta/Alt+IME shortcut, right/middle
mouse, lostpointercapture aaya tha. Is wave mein keyboard/touch
shortcut ke aur kinare: modifier ke saath game keys, IME
composition, repeat keydown, text dabbe mein focus, browser
shortcut (Ctrl+R/W/T), keyup miss, touch+keyboard saajha holder.
Niyam wahi: kharab input se daba atke nahi, jhoothi jeet na ho,
normal input ka simHash/behaviour barkarar, ank Latin, sankhya
invent nahi.

**Honest state: pilot gate 0/10, users 0, revenue ₹0, real phone
UNTESTED.** Saboot Node unit test hai
(`test/input-shortcut-wave55.test.mjs`, 13 test, 13/13 pass; saath
mein input-blur-wave54 + input-holder-wave53 + input + touch +
touch-audit-wave28 + wave8-touch-hinglish + gameplay + exporter +
export-play-sim + export-regression + export-shrink +
export-shrink-wave54 + app + integration + editor-keys kul 147
pass, 1 fail (kul 148) — ek fail neeche pin note mein).
Board/ledger/README numbers is task mein nahi chhue — coordinator
integrate karega. Push/commit nahi kiya. Export size pin nahi
badhaya: is run mein sabse bada export (pahadi-rasta, hi)
106,346 B, 106 KiB pin se 2,198 B neeche (export-shrink +
export-shrink-wave54 dono pass; parallel kaam se ye ank
integration par badal sakta hai, pin wahi hai).

## Jaanch ka natija: asal bug mile, fix hue

| Kinara | Pehle (galat) | Ab |
|---|---|---|
| Wahi pointer ka right/middle `pointerup` (`src/touch.js`) | Left mouse/touch daba ho, right dabakar chhodo to `pointerup` (button 2, wahi pointerId) primary daba kaat deta tha — khiladi ruk jata, koi repeat wapas nahi lagata. Wave54 ne right *down* roka tha, right *up* bacha tha | Non-primary up ignore, preventDefault bhi nahi (context menu bacha). `pointercancel`/`pointerleave`/`lostpointercapture` button>0 par bhi chhodte hain, taaki daba atke nahi |
| IME `key='Process'` / `keyCode=229` (`src/input.js`) | Composition confirm par kuch browser (Safari kinara) `isComposing=false` ke saath Process/229 bhejte hain: Space se kood, KeyD se daud, preventDefault IME bhi rokta tha. Editor-keys mein ye guard pehle se tha, game input mein nahi | Process/229 keydown ignore, preventDefault bhi nahi. Dabi key ka Process keyup release karta hai; composition ke baad asal key chalti hai |
| `preventDefault` throw | Keydown/touch press par throw ho to daba lost; touch release par throw ho to token delete se pehle ruk kar daba **atka** rehta tha | Holder pehle badalta hai, preventDefault `pdSafe` se alag try mein. Synthetic event mein preventDefault na ho/function na ho to bhi chup |
| Kharab event getter | `ctrlKey`/`code`/`target`/`button`/`pointerId` getter throw kare to listener se bahar throw; keyup par daba atka | Keydown chup ignore (shortcut/typing na ruke); code getter kharab keyup par keyboard ke saare holder chhoote, touch holder bacha; touch release getter kharab ho to us button ka daba chhoote |
| Touch button focus mein Space/Enter | Touch button asal `<button>` hai: keyboard se tab karke Space/Enter dabane par kuch nahi hota tha (game input BUTTON+Space ko click maan kar ignore karta hai, button par koi handler nahi tha) — keyboard user ke liye band control | Button par Space/Enter (NumpadEnter samet) hold karta hai, keyup/blur/unbind par chhootta hai, repeat ek holder. Modifier/IME ke saath activation nahi, preventDefault bhi nahi. Scroll/click-activation roka jaata hai taaki hold hi kaam kare |
| Ctrl/Meta/Alt + game-key **keyup** | Keydown shortcut bacha tha, par keyup preventDefault karta tha (Ctrl+W keyup samet) | Modifier keyup release karta hai, preventDefault nahi. Browser shortcut dono taraf bacha |

## Baaki jaanch: sahi nikli, test mein pin hai

| Kinara | Haal |
|---|---|
| Normal behaviour | 180 tick mila-jula run (enemy + platform + timer + jump) hash `32c708e1` Wave48–54 pin ke barabar |
| Browser shortcut | Ctrl+R/W/T, Meta+W, Alt+ArrowLeft, Ctrl+Space: na holder, na preventDefault (keydown+keyup). Shift+W kood chalta hai |
| Text dabba focus | INPUT/TEXTAREA/SELECT/contentEditable mein WASD/Space/Arrow na game, na preventDefault. BUTTON/A/SUMMARY par Space click hai kood nahi, Arrow chalta hai. Focus text mein jaaye to keyup wahi release kare |
| Repeat keydown | 50 repeat ek holder, ek keyup kaafi. Modifier+repeat ignore, modifier chhute hi repeat holder lagata hai. Form mein repeat ignore, holder bacha |
| Keyup miss | Blur par daba chhootta hai, focus wapas aane par purana daba khud nahi lagta, key ab bhi dabi ho to repeat phir lagata hai. Touch-button Space hold blur (tab gaya) par chhootta hai |
| Touch+keyboard saajha | Game key + touch pointer + touch-button Space teen holder: ek-ek chhode baaki bache. Window blur keyboard holder chhodta hai, touch apna |
| Sim mein asar | Right-up ke baad khiladi chalta rehta hai; Process Space kood nahi lagata |
| Export player | Exported right-up guard, Process guard, touch-button Space hold+blur — src jaisa vyavhaar (fake-DOM probe boot) |

## Pin note (coordinator ke liye)

- `test/touch.test.js` ka pin "har button par 5 listener" ab 8 hai
  (`keydown`/`keyup`/`blur` naye genuine listener, touch-button
  keyboard activation ke liye). Is task ke scope mein woh file
  nahi chhui; integration par pin 5 → 8 karna hai. Upar ke 148
  mein ekmatra fail yahi hai, vyavhaar ka fail nahi.

## Seema / note

- Keyboard `detach()` daba hua maan waisa hi chhodta hai (purana
  pin, Wave53/54 note barkarar); app/exporter keyboard detach
  karte hi nahi.
- Editor mein Shift+Enter dabaye rakhne par repeat `placeEntity`
  intent deta hai: khade-khade repeat ek hi cell par entity
  stack karta hai, par hold+arrow se coin ki line bhi usi se
  banti hai. Is task mein nahi badla — coordinator ka faisla hai
  ki repeat rokein ya same-cell dedup karein. Paint/erase/fill
  repeat idempotent hai (history nahi badhta), Ctrl+Z repeat
  jaan-bujh kar chalta hai.
- App/export mein custom `role=textbox/slider` ya shadow-DOM
  text dabba nahi hai, isliye form guard tag/contentEditable par
  hi hai; aisa element aaye to guard badhana hoga.
- Asal phone/browser par IME Process, same-pointer right-up aur
  touch-button Space ka vyavhaar **UNTESTED** hai; jaanch Node
  test hai, export jaanch fake-DOM probe boot hai.

## Chhue gaye file

- `src/input.js` — IME Process/229 guard, modifier keyup par
  preventDefault nahi, `pdSafe`, kharab event getter guard,
  form-control target getter fail-safe
- `src/touch.js` — non-primary pointerup ignore,
  preventDefault-throw/getter guard, touch-button Space/Enter
  keyboard hold + blur release
- `test/input-shortcut-wave55.test.mjs` — naya, 13 test
- `docs/INPUT-SHORTCUT-WAVE55.md` — ye doc
