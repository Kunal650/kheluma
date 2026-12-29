# Dialog Focus Aur — Wave 59 Task 359

Wave 58 mein card Escape ke kinare fix hue the
(`docs/DIALOG-ESCAPE-WAVE58.md`). Is wave mein focus ke bache hue
kinare: stacked dialog, focus trap Tab/Shift+Tab, opener
gaya/disabled, koi focusable nahi, Escape repeat, card/modal focus
chori — aur export player ka card, jo Wave 58 mein jaan-bujh kar
chhoda gaya tha. Niyam wahi: ek Escape = ek dialog, upar wala
pehle, modal ke andar focus atke, zinda focus kheeche na jaaye,
focus mare to canvas ghar hai body nahi, normal behaviour/simHash
barkarar, ank Latin, sankhya invent nahi.

**Honest state: pilot gate 0/10, users 0, revenue ₹0, real phone /
screen-reader UNTESTED.** Saboot Node unit test hai
(`test/dialog-focus-wave59.test.mjs`, 10 test, 10/10 pass; pehle
9 kinare fail hokar bug sabit hue, phir fix hue. Saath mein Wave
56/57/58 focus/dialog, accessibility-audit, a11y, app, help-overlay,
open-card-language, hud, share-qr, editor-memory-leak,
input-shortcut/blur/holder, keyboard-editor aur export
shrink/degraded/regression test bhi chalaye, sab pass; poora suite
coordinator integration par chalega). Board/README/LEDGER/
CHANGELOG/index/strings/sw.js nahi chhue. Push/commit nahi kiya.

## Jaanch ka natija: asal bug mile, fix hue

| Kinara | Pehle (galat) | Ab |
|---|---|---|
| QR modal Escape/Tab guard (`src/qr.js`) | Ctrl/Meta/Alt+Escape aur IME composing wala Escape bhi QR modal band kar deta tha (card par Wave 58 guard tha, modal par nahi); dabaye rakha repeat bhi. Ctrl/Alt/composing Tab trap mein rok liya jaata tha | Modifier/composing Escape modal band nahi karta, roka bhi nahi jaata; Shift+Escape saada Escape jaisa band karta hai. Repeat Escape band nahi karta par roka jaata hai taaki neeche wale dialog tak na jaaye. Modifier/composing Tab trap nahi rokta; saada Tab/Shift+Tab/repeat Tab trap mein atke rehte hain |
| QR opener kharab (`src/qr.js`) | Band hone par opener disabled/chhupa ho ya focus throw kare/na lage to focus mare hue band button/body par girta tha (sirf DOM se gaya opener sambhaala tha) | Opener par koshish ke baad focus laga ya nahi jaancha jaata hai; na lage to bacha hua modal ho to uske andar, warna canvas ghar par. Gaye hue opener ko focus karne ki koshish nahi (Wave 57 pin barkarar). Zinda bahar wala focus kheeche nahi jaata |
| Stacked QR, neeche wala band (`src/qr.js`) | Do dialog ek ke upar ek hon, focus body par gira ho aur neeche wala band ho jaaye to focus uske opener (upar wale modal ke bahar) par chala jaata tha — upar wale ka trap toot jaata tha | Stack entry mein `focusInside` bhi hai: neeche wala band ho to focus upar wale modal ke andar wapas. Upar wala band ho to uske opener par wapas (Wave 57 pin barkarar, agla Tab neeche wale trap mein kheechta hai) |
| Share panel band, QR khula (`src/app.js`) | Theme/rename/adopt se share panel band ho to khula QR overlay chhup jaata tha, focus band button par mar kar body par girta tha, zoom ka `aria-expanded` true atka rehta tha | `hideShareCard` overlay band karte samay `aria-expanded` sync karta hai; focus overlay ke andar/body par ho to canvas ghar par jaata hai, zinda bahar wala focus (theme select jaisa) kheeche nahi jaata |
| Card band, opener na lage/na ho (`src/app.js`) | Opener ka `focus()` chup-chaap na lage (throw bhi na kare) to focus mare hue dismiss par atka rehta tha; card body focus se khula ho (opener record hi nahi) to band par focus body par girta tha | Focus laga ya nahi jaancha jaata hai; na lage to modal mein doosra kinara, warna canvas. Opener record na ho to bhi ghar canvas hai |
| Bhasha badlaav, card focus (`src/app.js`) | Khule card ka bhasha rerender naya dismiss focus na le paaye (disabled/throw/na lage) ya focus wale node ka selector hi na ho to focus mare hue purane node/body par girta tha | Naya node kaam ka ho to wahi focus le; na le paaye to card dabba khud `tabindex=-1` se focus leta hai. Focus card ke bahar ho to rerender use kheeche nahi |
| Export player card (`src/exporter.js`) | Escape handler sirf card dabbe par tha: focus Tab se bahar jaaye to Escape card band hi nahi karta tha. Modifier/composing/repeat/typing wala Escape bhi band kar deta tha. Koi focusable na ho to focus opener par atka rehta tha; opener disabled/gaya/throw/na-lage to focus body par girta tha | App card wale niyam: doc par bhi Escape (typing/modifier/composing/repeat guard ke saath, ek Escape ek baar), koi focusable na ho ya focus na lage to card dabba `tabindex=-1` se focus le, opener kharab ho to canvas ghar, zinda bahar wala focus kheeche nahi, typing dabbe ka focus churaaye nahi |

## Baaki jaanch: sahi nikli / niyam pin hai

| Kinara | Haal |
|---|---|
| Normal behaviour | 180 tick mila-jula run hash `32c708e1` Wave 48–58 pin ke barabar |
| Card non-modal | Card mein Tab trap nahi hai, Tab roka nahi jaata (jaan-bujh kar, Wave 57/58 seema). Trap sirf QR overlay (`aria-modal=true`) ka hai, export card bhi non-modal hai |
| Stacked ek Escape ek dialog | Card ke upar QR aur QR ke neeche card wale Wave 57/58 vyavhaar barkarar; repeat Escape dusra dialog band nahi karta, dono disha pin hai |
| Export size | Bootstrap bada hone se Wave 55 shrink headroom pin tootta tha; card code compact karke pin phir pass hai, pin badhaya nahi gaya |

## Seema / note

- Asal app mein QR overlay ek hi hai; stacked QR wala fix
  `wireShareQrZoom` ke dobara istemaal/aage ke dialog ke liye hai,
  card+QR wala asal stacked haal Wave 57/58 test mein pin hai.
- Upar wala QR band hone par focus uske opener par jaata hai,
  chahe neeche ek aur modal khula ho (Wave 57 pin); agla Tab use
  neeche wale trap ke andar kheechta hai.
- Export card ka `tabindex=-1` card dabbe par hamesha lagta hai
  (programmatic focus ke liye); Tab order mein woh nahi aata.
- Asal phone/browser par doc-level Escape, repeat rokna, canvas
  ghar fallback aur stacked focus wapas **UNTESTED** hai; jaanch
  Node fake-DOM test hai (event object card se doc tak ek hi
  jaata hai, asal browser jaisa; disabled/chhupa element focus
  nahi leta, ye fake mein bhi waisa hi hai). Screen-reader
  (TalkBack/VoiceOver/NVDA) bhi UNTESTED.

## Chhue gaye file

- `src/qr.js` — Escape/Tab modifier/composing/repeat guard, opener
  focus na lage to modal/canvas fallback, stacked neeche wala band
  ho to focus upar wale modal ke andar
- `src/app.js` — share panel band par QR focus/`aria-expanded`
  sync, card band par focus-na-lage/opener-na-ho to canvas, bhasha
  rerender par focus mare nahi, card khulne par focus na lage to
  card dabba
- `src/exporter.js` — export card ko app wale focus/Escape niyam
  (compact, size pin barkarar)
- `test/dialog-focus-wave59.test.mjs` — naya, 10 test
- `docs/DIALOG-FOCUS-WAVE59.md` — ye doc
