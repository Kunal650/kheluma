# Input Holder Aur — Wave 53 Task 328

> **Wave 55 sweep note:** holder/blur ke aur kinare Wave 54
> Task 334 mein band hue (`docs/INPUT-BLUR-WAVE54.md`):
> pagehide par atka daba, Ctrl/Meta/Alt + IME shortcut par
> game chalna, inherited action naam par throw (neeche ka
> "anjaan action be-asar" aadha tha), right/middle mouse
> hold, `lostpointercapture` par atka daba, aur rebind
> normalization ka holder kaatna — sab fix. Neeche detach
> wali seema ab bhi waisi hai. Ye doc us samay ka record
> hai. Real phone ab bhi UNTESTED hai.

Wave 52 (`docs/SIM-SNAPSHOT-WAVE52.md`) mein saajha holder registry
aaya tha: keyboard+touch ek hi state par, har source apna holder,
aakhiri chhode tabhi band. Is wave mein holder ke aur kinare:
teen holder, blur/visibility par release, bhasha badalna daba
button, exporter ke andar holder, repeat keydown, touch cancel.
Niyam wahi: kharab input se daba atke nahi, jhoothi jeet na ho,
normal input ka simHash/behaviour byte-identical, ank Latin,
sankhya invent nahi.

**Honest state: pilot gate 0/10, users 0, revenue ₹0, real phone
UNTESTED.** Saboot Node unit test hai
(`test/input-holder-wave53.test.mjs`, 10 test, 10/10 pass; saath
mein sim-snapshot-wave52 + sim-input-boolean-wave51 +
sim-boolean-wave50 + input + touch + touch-audit-wave28 +
wave8-touch-hinglish + gameplay + exporter + export-play-sim +
export-regression + export-shrink + app + integration kul
128/128 pass). Board/ledger/README numbers is task mein nahi
chhue — coordinator integrate karega. Push/commit nahi kiya.
Export size pin nahi badhaya: is run mein sabse bada export
107,269 B, 106 KiB pin se 1,275 B neeche (export-shrink pass;
parallel kaam se ye ank integration par badal sakta hai, pin
wahi hai).

## Jaanch ka natija: asal bug mile, fix hue

| Kinara | Pehle (galat) | Ab |
|---|---|---|
| Window blur / page hidden, key dabi (`src/input.js`) | `keyup` kabhi nahi aata, daba hamesha atka — khiladi bina dabaye chalta rehta | `watchBlurHidden`: blur/hidden par sirf apne keyboard holder chhodo, touch holder daba rahe. Focus wapas aaye aur key ab bhi dabi ho to repeat keydown phir holder lagata hai. Target document ho to `defaultView` blur bhi |
| Page hidden / blur, touch daba (`src/touch.js`) | `pointercancel` hamesha nahi aata, daba atka reh sakta tha | Root ke `ownerDocument`/`defaultView` par wahi watcher: sirf apne touch holder chhodo, keyboard bache. Unbind listener bhi hatata hai — bhasha cycle mein listener jama nahi hote |
| Ek hi button par do ungliyan | Holder binding ka ek token tha: ek ungli uthi/cancel/leave hui to doosri dabi hui bhi band | Har `pointerId` apna holder token. Anjaan pointerId ka up/cancel/leave kisi ka holder nahi kaatta. Bina-id release ek hi ungli ho to wahi chhodta hai, do hon to koi nahi kat-ti (kisiki hai, pata nahi) |
| `setInputHeld` primitive state | WeakMap key na banne par throw (`null`, string, number) | Chup return; kharab state handler nahi girata (Wave51 niyam). Anjaan action bhi be-asar, doosre holder ko nahi kaatta |

## Baaki jaanch: sahi nikli, test mein pin hai

| Kinara | Haal |
|---|---|
| Teen holder | ArrowRight+KeyD+touch teenon kramon mein: pehle do release par daba rahe, aakhiri par band. Beech mein unbind (touch gaya, keyboard bache) aur beech mein blur (keyboard gaye, touch bacha) bhi pin hai |
| Bhasha badalna daba button | app `applyLang` kram (unbind → nayi bhasha HTML → bind) teen cycle: do ungliyan dabaye bhasha badle to purana daba atke nahi, purane element ke der wale event be-asar, naya button daba nahi. Keyboard+touch dabaye badle to keyboard har cycle bacha rahe, rebind normalization kaate nahi |
| Repeat keydown | 20 repeat par bhi ek keyup kaafi (holder nahi badhta). Do key ke ghule repeat: ek chhodo doosra daba rahe. Daba key + focus form mein: repeat ignore, holder rahe, form mein keyup release kare. Key form mein dabi (ignore), focus bahar, repeat aaya to holder lagta hai. Button par Space ka keyup touch jump holder nahi kaatta |
| Touch cancel/leave | Cancel/leave ek ungli ka, doosri bachi rahe. Up ke baad cancel no-op. Wahi pointerId duplicate down par ek up kaafi. Cancel ke baad wahi ungli phir dabaye to chalta hai |
| Holder alag-alag | Wahi holder do action par aur do state par alag hai. Kabhi na dabaye holder ka release doosre ko nahi kaatta. Frozen state par throw nahi, daba lagta bhi nahi. `ownerDocument` getter throw kare to bhi bind/press/unbind chalta hai |
| Sim mein asar | Blur ke baad khiladi rukta hai (atka dabav ghaseet-ta nahi). Do ungliyon mein ek cancel ho to khiladi chalta rahe, doosri up ho to ruke |
| Export player | Boot asal mein blur+visibility listener lagata hai. Exported teen holder + blur + do-ungli cancel + touch visibility release + unbind listener-saaf, src jaisa vyavhaar |
| Normal behaviour | 180 tick mila-jula run (enemy + platform + timer + jump) hash `32c708e1` Wave48–52 pin ke barabar |

## Seema / note

- Keyboard `detach()` daba hua maan waisa hi chhodta hai (purana
  pin, `test/input.test.js`); detach ke baad blur listener bhi
  hat jaata hai, isliye woh daba blur se bhi nahi chhootta.
  App/exporter keyboard detach karte hi nahi.
- Blur/hidden par keyboard aur touch apne-apne holder chhodte
  hain; asal app/exporter mein dono watcher ek hi window/document
  par hain, isliye dono saaf hote hain. Akele ek source bandha ho
  to doosre ka holder jaan-boojhkar nahi kat-ta.
- Haath se `state.right = true` kiya maan holder nahi hai
  (Wave52 pin barkarar).
- Asal phone par blur/hidden/pointercancel ka vyavhaar
  **UNTESTED** hai; jaanch Node test hai, export jaanch fake-DOM
  probe boot hai.

## Chhue gaye file

- `src/input.js` — `setInputHeld` primitive-state guard,
  `watchBlurHidden` saajha watcher, `attachKeyboard` blur/hidden
  release + detach par listener saaf
- `src/touch.js` — har ungli (`pointerId`) apna holder, blur/hidden
  release, unbind par listener saaf
- `test/input-holder-wave53.test.mjs` — naya, 10 test
- `docs/INPUT-HOLDER-WAVE53.md` — ye doc
