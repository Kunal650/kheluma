# Input Blur Aur — Wave 54 Task 334

> **Wave 55 sweep note:** neeche pin note mein likha
> `test/touch.test.js` ka listener pin integration par
> update ho gaya hai (4 se 5 `lostpointercapture` samet, Wave 55 mein focus-hold keydown/keyup/blur se 8)
> — upar ginaya ek fail usi purane pin ka tha, vyavhaar ka
> nahi. Board numbers wala pending daava bhi integration
> se pehle ki haalat hai; current board `docs/BOARD.md`
> par hai. Ye doc us samay ka record hai. Real phone ab
> bhi UNTESTED hai.

Wave 52/53 mein saajha holder registry aur blur/visibility release
aaya tha. Is wave mein uske aur kinare: pagehide, modifier shortcut,
element target, touch mouse button, lostpointercapture, inherited
action naam, rebind normalization. Niyam wahi: kharab input se daba
atke nahi, jhoothi jeet na ho, normal input ka simHash/behaviour
barkarar, ank Latin, sankhya invent nahi.

**Honest state: pilot gate 0/10, users 0, revenue ₹0, real phone
UNTESTED.** Saboot Node unit test hai
(`test/input-blur-wave54.test.mjs`, 12 test, 12/12 pass; saath mein
input-holder-wave53 + sim-snapshot-wave52 +
sim-input-boolean-wave51 + sim-boolean-wave50 + input + touch +
touch-audit-wave28 + wave8-touch-hinglish + gameplay + exporter +
export-play-sim + export-regression + export-shrink + app +
integration kul 139 pass, 1 fail (kul 140) — ek fail neeche pin note mein).
Board/ledger/README numbers is task mein nahi chhue — coordinator
integrate karega. Push/commit nahi kiya. Export size pin nahi
badhaya: is run mein sabse bada export 107,003 B, 106 KiB pin se
1,541 B neeche (export-shrink pass; parallel kaam se ye ank
integration par badal sakta hai, pin wahi hai).

## Jaanch ka natija: asal bug mile, fix hue

| Kinara | Pehle (galat) | Ab |
|---|---|---|
| `setInputHeld` inherited action (`src/input.js`) | `'toString'`/`'constructor'`/`'__proto__'`/`'hasOwnProperty'` action par `holders.add is not a function` throw — Wave53 ka "anjaan action be-asar" aadha tha | Holder registry null-proto: anjaan/inherited/Symbol action chup be-asar, asal holder nahi kat-ta, proto saaf |
| Pagehide (bfcache/nav) | Sirf blur/visibility: page cache mein gaya, wapas aaya to daba atka reh sakta tha, keyup/pointerup kabhi nahi | `watchBlurHidden` blur node par `pagehide` bhi: keyboard+touch apne holder chhodte hain, pageshow/focus par purana daba wapas nahi lagta, stale keyup/up naye holder ko nahi kaatte |
| Ctrl/Meta/Alt + game key, IME composition | Ctrl+KeyD / Alt+Arrow game chalata tha aur `preventDefault` browser shortcut bhi rokta tha; composition Space kood lagata tha | Modifier/composition keydown ignore, preventDefault bhi nahi. Shift ke saath daba chalta hai. Ctrl chhod kar key dabi rahe to repeat holder lagata hai; dabi key ka ctrl+keyup release karta hai |
| Element (canvas) keyboard target | `target.document` na milne par doc=element: visibility listener element par (kabhi nahi aata), window blur miss — daba atka | `ownerDocument`/`defaultView` se asal doc/win: window blur + visibility dono. Getter throw par target blur phir bhi kaam karta hai |
| Touch right/middle mouse | `button` 1/2/5 (right/middle/eraser) daba lagata tha, context menu ke saath hold | Non-primary button ignore, preventDefault bhi nahi. Primary (0) aur bina-button (touch) waisa hi |
| `lostpointercapture` | Capture kho jaye (element hata/interruption) bina pointerup/cancel ke to daba atka | `lostpointercapture` release: ek ungli ka capture khoye to doosri/keyboard bache, up ke baad aaye to no-op |
| Touch watcher doc fallback | Root ke paas `ownerDocument` na ho to blur/visibility watcher hi nahi, button ke paas doc hote hue bhi | Root doc na mile (ya getter throw kare) to pehle button ka `ownerDocument` |
| Unbind/detach remove throw | `removeEventListener` throw par unbind beech mein rukta tha, holder atka, dobara unbind bhi be-asar (bound flag) | Har remove alag try: holder hamesha chhootta hai. Detach bhi waisa hi + double detach no-op. Aadha attach (keydown add throw) watcher leak nahi karta |
| Rebind normalization | State maan non-boolean (haath se `1`) aur keyboard holder daba ho to touch bind normalization `false` kar deti thi — daba kat gaya | Non-boolean maan holder registry se sync: holder daba ho to `true`, na ho to `false`. Haath se `true` bind par bacha rehta hai (Wave52 pin), press+release use `false` karta hai |
| `watchBlurHidden` kharab input | `blurNodes` null/string par throw; `visibilityState` getter throw kare to `hidden=true` bhi miss; fn throw kare to listener throw | Akela node/null/string chup; dono visibility sanket alag-alag padhe jaate hain; fn throw listener mein hi rukta hai; double unwatch no-op |

## Baaki jaanch: sahi nikli, test mein pin hai

| Kinara | Haal |
|---|---|
| Normal behaviour | 180 tick mila-jula run (enemy + platform + timer + jump) hash `32c708e1` Wave48–53 pin ke barabar |
| Sim mein asar | Ctrl+KeyD aur right-click touch khiladi nahi ghaseette; pagehide ke baad khiladi rukta hai |
| Export player | Boot asal mein `pagehide` listener lagata hai. Exported modifier guard, right-click guard, pagehide par keyboard gaya touch bacha, lostpointercapture release, inherited action throw nahi — src jaisa vyavhaar |
| Visibility sanket | `hidden` akela aur `visibilityState='hidden'` akela, dono release; visible par kuch nahi |

## Pin note (coordinator ke liye)

- `test/touch.test.js` ka purana pin "har button par 4 listener"
  ab 5 hai (`lostpointercapture` naya genuine listener). Is task
  ke scope mein woh file nahi chhui; integration par pin 4 → 5
  karna hai. Upar ke 140 mein ekmatra fail yahi hai, vyavhaar
  ka fail nahi.

## Seema / note

- Keyboard `detach()` daba hua maan waisa hi chhodta hai (purana
  pin, Wave53 note barkarar); detach ke baad blur/pagehide listener
  bhi hat jaata hai. App/exporter keyboard detach karte hi nahi.
- Pagehide par keyboard aur touch apne-apne holder chhodte hain;
  asal app/exporter mein dono watcher ek hi window par hain, isliye
  dono saaf hote hain.
- Asal phone par pagehide/bfcache/lostpointercapture ka vyavhaar
  **UNTESTED** hai; jaanch Node test hai, export jaanch fake-DOM
  probe boot hai.

## Chhue gaye file

- `src/input.js` — null-proto holder registry, `watchBlurHidden`
  pagehide + kharab-input guard, modifier/composition guard,
  element target doc/win resolution, detach/attach saaf
- `src/touch.js` — non-primary mouse button ignore,
  `lostpointercapture` release, watcher doc fallback, unbind
  remove-throw guard, rebind normalization holder-sync
- `test/input-blur-wave54.test.mjs` — naya, 12 test
- `docs/INPUT-BLUR-WAVE54.md` — ye doc
