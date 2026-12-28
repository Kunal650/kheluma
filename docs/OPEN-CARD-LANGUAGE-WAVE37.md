# Khula Card Bhasha — Kinare Aur — Wave 37 (Task 246)

> **Wave 39 sweep note:** is doc ne khule card ka re-render
> jaancha tha, `lang` attribute nahi. Wave 38 Task 252 mein
> `lang` jaanch par paanch bug mile aur fix hue (tour card
> `lang="hinglish"`, signboard/rule user-text par galat lang
> aadi — `docs/CARD-LANG-ATTRIBUTE-WAVE38.md`). Ye doc us samay
> ka record hai; real screen-reader ab bhi UNTESTED hai.

Wave 36 (`docs/OPEN-CARD-LANGUAGE-WAVE36.md`, Task 241) ne khula
card bhasha badalne par re-render kiya tha. Is task mein uske
kinare jaanche: har card type × bhasha jodi (hi→en, en→hinglish,
hinglish→hi), content/state/focus bacha ya nahi, wahi bhasha par
shunya write, band karke dobara kholna, tezi se bhasha badalna.
Do asal bug mile, dono fix hue.

**Sach:** real phone aur real screen-reader (TalkBack /
VoiceOver / NVDA) par **UNTESTED** hai — yahan fake-DOM se
vyavhaar pin hota hai (innerHTML/text write-count, focus kis
element par hai, node wahi raha ya naya bana). Share-card ke
liye fake canvas hai, asal canvas/PNG nahi jaancha. Users 0,
revenue ₹0.

## Bug 1: rule card Hinglish mein English sandesh, `lang="hi"` ke saath

Rule `showText` card ka render tha `l === 'hi' ? textHi : textEn`
— matlab Hinglish mein English sandesh, lekin card ka button
"ठीक है", aria-label "बोर्ड का संदेश" aur `<p lang="hi">` (kyunki
signboard module sirf hi/en jaanta hai). Screen-reader English
sandesh ko Hindi awaaz mein padhta, aur ye signboard card aur
exporter dono se ulta tha (wahan Hinglish = Hindi sandesh,
kyunki board/rule text mein Hinglish field hai hi nahi).

Fix (`src/app.js`): `l === 'en' ? textEn : textHi` — exporter
jaisa. Ab en→hinglish par Hindi sandesh + Hindi button aata
hai, aur hinglish→hi par HTML bilkul wahi rehta hai isliye
shunya write (signboard jaisa hi vyavhaar).

## Bug 2: update banner ke button bhasha par dobara bante the, focus udta tha

Wave 36 doc ki seema thi: "update banner ke button re-render par
naye bante hain; programmatic bhasha badlaav banner-button focus
ke saath ho to focus ud sakta hai." App-level fake test se prove
hua: banner khula, focus "बाद में" par, bhasha badli — `onChange`
`banner.innerHTML = ''` karke naye button bana deta tha, focus
wala node mar gaya.

Fix (`src/app.js`): banner ke node (sandesh + dono button) ek hi
baar bante hain; bhasha badalne par sirf text badalta hai, woh
bhi tab jab asal mein alag ho (wahi text dobara likhne se
aria-live duplicate announcement hota). Focus, listener aur
state teeno bache rehte hain. Band (dismiss) banner bhasha par
nahi khulta; naya offer aaye to wahi node nayi bhasha ke text
ke saath dikhte hain.

## Kya jaancha (sab fake-DOM test se pin)

| Card | hi→en | en→hinglish | hinglish→hi | Wahi bhasha | Band→dobara | Tez chakkar |
|---|---|---|---|---|---|---|
| Validate (sahi + galtiyon wala) | 1 write, wahi result/line-ginti | 1 write | 1 write, bilkul wahi HTML wapas | 0 write | band par 0 write, dobara nayi bhasha mein; focus kholne wale par | 4 badlaav = 4 write |
| Keyboard help (`?`) | 1 write | 1 write | 1 write | 0 write | Escape band, focus canvas par, dobara nayi bhasha mein | 3 = 3 |
| Signboard (play) | 1 write, board text + OK | 1 write, Hindi text/label wapas | 0 write (wahi HTML), focus na hile | 0 write | dismiss → play dobara → board phir khula | 3 = 3 |
| Signboard sirf Hindi text | 1 write (button/aria English, sandesh Hindi, `lang="hi"` sach) | Hindi label wapas | — | — | — | — |
| Rule `showText` | 1 write | 1 write, Hindi sandesh (Bug 1 fix) | 0 write | 0 write | dismiss → play dobara → rule phir fire | 3 = 3 |
| Rule ek-tarfa text (sirf textEn / sirf textHi) | fallback sandesh wahi | wahi | wahi | — | — | — |
| Onboarding tour | 1 write, wahi step | 1 write, wahi step | 1 write | 0 write | finish/skip ke baad bhasha par na jage, seen-flag wahi | 3 = 3, step na hila |
| Update banner | wahi node, text English, focus bacha | wahi node, Hinglish text | wahi node, Hindi text | 0 text write | Later → band rahe; naya offer nayi bhasha mein (prompt-level); accepted ke baad chup | node wahi, aakhri bhasha sahi |
| Share-card panel caption | 1 text write, naam wahi theme English, focus panel button par bacha | theme Hindi label (Hinglish field nahi) | 0 write (caption wahi) | 0 write | theme badlaav se panel band → bhasha par caption na likhe → dobara share par nayi theme/bhasha caption | 3 = 3 |

Saath mein: khula card doosre card se badle (validate → help →
validate) to bhasha naye card par lagti hai, purana card nahi
jagta, aur band karne par focus aakhri kholne wale par jaata
hai. Focus card ke andar ho (programmatic badlaav) to naye
dismiss/next/finish button par bacha rehta hai — help,
signboard, rule, tour (step 2 ka next aur step 6 ka finish
dono) par jaancha. Bhasha select se badle to focus select par
hi rehta hai.

Share-card caption Wave 36 mein sirf wiring source-assert se pin
tha; ab fake canvas (`globalThis.document` stub, ctx no-op)
se asal panel khulna, caption badalna, band/dobara khulna —
sab vyavhaar se jaancha gaya. Asal canvas par PNG kaisa banta
hai, woh ab bhi is test ke bahar hai.

## Seemaein (honest)

- Real phone par bhasha select + khula card/banner ek saath,
  aur screen-reader re-render ko kis kram mein sunata hai —
  **UNTESTED**. Update banner ab node nahi badalta, sirf
  sandesh text badalta hai; asal TalkBack/VoiceOver usey
  announce karega ya nahi, ye phone par hi pata chalega.
- Signboard/rule/share-caption mein Hinglish ke liye alag field
  nahi hai, isliye Hinglish mein Hindi text/label aata hai —
  ye purana vyavhaar hai, is task mein sirf rule card ko usi
  par laaya gaya (pehle woh akela English deta tha). Hinglish
  board text jodna scope expansion hota, nahi kiya.
- Tour band (skip/finish) hone ke baad dobara nahi khulta —
  seen-flag ka purana vyavhaar hai, bhasha usey nahi jagati,
  yahi pin hai.
- Export player mein bhasha switch hi nahi hai (bhasha export
  par fix hoti hai), isliye wahan ye kinare nahi hain; rule
  sandesh ka chunaav ab exporter se milta hai.

## Test

`test/open-card-language-more.test.mjs` — 13 naye test, sab
pass. Fix se pehle chalaya to 13 mein 3 fail the: rule Hinglish
(Bug 1), update banner node/focus (Bug 2), aur ek test ki apni
galti (share-card element `els.get` se undefined — `getEl` se
theek ki, woh product bug nahi tha).

Sambandhit purane test (open-card-language, hud-live-text-more,
hud-aria-live-editor, onboarding, pwa, signboard, help-overlay,
validate-progress, validator, validator-hi, wave7-apply-lang,
i18n, hindi-copy, hindi-copy-guard, app, a11y,
accessibility-audit, editor-keys, keyboard-editor-full,
share-card-auto, share-card-phone-fallback, share-card-qr,
rules, gameplay, session) — 316 pass, 0 fail.

Badli files: `src/app.js` (do fix), naya test, ye doc. Board
numbers / README / index / LEDGER / CHANGELOG / sw.js nahi
chhue — coordinator integrate karega. Push nahi kiya,
push-staging nahi chhua.
