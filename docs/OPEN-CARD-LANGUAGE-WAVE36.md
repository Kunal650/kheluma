# Khula Card Bhasha Badle To Update — Wave 36 (Task 241)

Wave 35 doc (`docs/HUD-LIVE-TEXT-WAVE35.md`) ki seema thi: khula
card (help / validate / signboard / onboarding tour) bhasha
badalne par purani bhasha mein rehta tha, jab tak band karke
dobara na kholo. Baaki UI (status/HUD/hint/preview/tutorial/
banner/prompt) badal jaata tha, card nahi. Is task mein woh
seema fix hui.

**Sach:** real phone aur real screen-reader (TalkBack /
VoiceOver / NVDA) par **UNTESTED** hai — yahan fake-DOM se
vyavhaar pin hota hai (innerHTML write-count, focus kis element
par hai). Users 0, revenue ₹0.

## Bug kaise prove hua

Pehle `test/open-card-language.test.mjs` likha, fix se pehle
chalaya: **11 mein 9 fail** — validate/help/signboard/rule
sandesh/tour card bhasha badalne par Hindi mein atke rahe,
`tour.setLang` / `prompt.setLang` the hi nahi. 2 pass pehle se
sahi vyavhaar pin karte hain: band card bhasha par nahi khulta,
aur focus bhasha-select par rehta hai.

## Fix

`src/app.js` mein ek hi `#card` hai; saare card `showCard(html)`
se khulte the aur HTML string ek baar banta tha — isliye bhasha
badalne par kuch re-render nahi hota tha. Ab:

- Har caller `showCard(html, { render, wire? })` deta hai.
  `render(lang)` wahi content nayi bhasha mein banata hai;
  content/state closure mein bandha hai, isliye **wahi** validate
  result (dobara jaanch nahi), **wahi** tour step, **wahi** board
  entity/sandesh rehta hai — sirf bhasha badalti hai.
  `wire()` innerHTML ke baad button listener dobara lagata hai
  (tour ke next/back/skip/finish + highlight; innerHTML purane
  listener mita deta hai).
- `applyLang()` mein asal bhasha-badlaav par
  `rerenderOpenCard()` chalta hai: khula card ek innerHTML write
  mein nayi bhasha mein. Wahi bhasha dobara apply par koi write
  nahi (langChanged guard + wahi-HTML guard). Band card par kuch
  nahi hota (`hideCard` yaad saaf kar deta hai).
- **Focus:** bhasha select se badalti hai, isliye focus aam taur
  par select par hota hai — re-render use chhoota nahi, aur
  `cardReturnFocus` bhi wahi rehta hai jo card kholne wala tha
  (band karne par focus wahin jaata hai, lang select par nahi).
  Focus card ke andar ho (programmatic badlaav) to wahi
  `data-action`/`data-dismiss` button naye HTML mein focus leta
  hai — tour mein skip par focus tha to naye skip par bacha,
  test se pin hai.

Card jo ab bhasha ke saath badalte hain:

1. **Validate card** — result yaad rakha; error/warning message
   bhi nayi bhasha mein (messageHi/En/Hinglish teeno).
2. **Keyboard help card** (`?`) — help lines + aria-label + OK.
3. **Signboard card** (play) — board ka doosri bhasha wala text
   (`textHi`/`textEn`; na ho to purana fallback), dismiss label
   aur aria-label bhi. Hinglish mein signboard pehle ki tarah
   Hindi text/label par girta hai (module hi/en hi jaanta hai) —
   ye purana vyavhaar hai, is task mein nahi badla.
4. **Rule `showText` sandesh card** — `textHi`/`textEn` dono
   yaad, bhasha par doosra sandesh.
5. **Onboarding tour** — `src/onboarding.js` mein `tour.setLang()`
   naya: step/status/seen-flag wahi, labels nayi bhasha mein;
   galat bhasha Hindi. Naye button wiring ke saath kaam karte
   hain (next/back/skip test se pin).

Saath mein do khule panel/banner bhi wahi bimari rakhte the:

6. **Update banner** — `src/pwa.js` mein `prompt.setLang()` naya:
   dikhta prompt ho aur bhasha asal mein badli ho to ek notify
   nayi bhasha mein, state wahi; band prompt/wahi bhasha par
   chup. `applyLang` use nayi bhasha deta hai.
7. **Share-card panel caption** — khula panel ho to caption
   (game naam • theme label) nayi bhasha mein; heading/button/
   alt pehle se `apply-lang.js` binding se badalte the. Caption
   ka vyavhaar fake-DOM mein **nahi** jaancha gaya (share card
   asal canvas maangta hai) — sirf wiring source-assert se pin
   hai. Ye seema sach hai, chhupayi nahi.

Jo pehle se sahi tha, chhua nahi: bada-QR overlay ke label/hint/
band button (`apply-lang.js` binding), help `<details>` overlay
(`renderTemplates` dobara banata hai), draft/backup/win-share/
tutorial/share-notice/tab-conflict banner (Wave 35), status/HUD/
hint/rule-preview. Export player mein bhasha switch hi nahi hai
(bhasha export par fix hoti hai), isliye wahan ye seema nahi hai.

## Seemaein (honest)

- Real phone par bhasha select + khula card ek saath kaisa dikhta
  hai, aur screen-reader re-render ko kis kram mein sunata hai
  (card `aria-live="polite"` hai, ek write jaata hai) —
  **UNTESTED**.
- Share-card caption upar likha hai: wiring pin hai, asal canvas
  wala vyavhaar nahi.
- Update banner ke button re-render par naye bante hain; focus
  us samay bhasha-select par hota hai, isliye focus card wala
  ilaaj wahan nahi lagaya. Agar kabhi programmatic bhasha
  badlaav banner-button focus ke saath ho to focus ud sakta hai.
- Signboard Hinglish fallback (Hindi text/label) purana hai;
  board text mein Hinglish field hi nahi hai.

## Test

`test/open-card-language.test.mjs` — 11 naye test, sab pass
(fix se pehle 9 fail, 2 pass). Sambandhit purane test
(hud-live-text-more, hud-aria-live-editor, onboarding, pwa,
signboard, help-overlay, validate-progress, validator,
validator-hi, wave7-apply-lang, i18n, hindi-copy, app, a11y,
accessibility-audit, editor-keys, keyboard-editor-full,
share-card-auto, rules, gameplay, session) — 271 pass, 0 fail.
Aur (exporter, export-door-more, export-play-sim, integration,
win-share-prompt, draft-recovery, backup-reminder, wave9-depth,
templates, tutorial-levels) — 131 pass, 0 fail.

Board numbers / README / index / LEDGER / CHANGELOG / sw.js
nahi chhue — coordinator integrate karega. Push nahi kiya.
