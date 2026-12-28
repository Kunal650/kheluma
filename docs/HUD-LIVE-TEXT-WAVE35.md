# HUD Live Text — Wave 35 (Task 237)

> **Wave 37 sweep note:** neeche "card bhasha badalne par purani bhasha mein rehta hai" wali seema Wave 36 Task 241 mein fix ho gayi hai (`docs/OPEN-CARD-LANGUAGE-WAVE36.md`) — ye doc us samay ka record hai, current seema nahi.

Wave 33–34 mein aria-live har-frame write fix hua tha (`setLiveText`
sirf badlaav par likhta hai). Is task mein uske kinare jaanche:
editor play/edit HUD, validate dobara, keyboard announcement,
jeet/haar, bhasha badalna, ek hi text dobara, khaali text, tez
badlaav. Fake-DOM write-count hi announcement ka proxy hai.

**Sach:** real screen-reader (TalkBack / VoiceOver / NVDA) par
**UNTESTED** hai — yahan sirf write-count contract pin hota hai.
Users 0, revenue ₹0. Nayi strings copy nahi chahiye thi.

## Mile asal bug aur fix

1. **Draft banner boot par do baar render** — `renderDraftBanner()`
   boot par aur phir `applyLang()` se bhi chalta tha; wahi
   aria-live banner do baar banta tha (duplicate announcement ka
   risk, focus bhi ud sakta tha). Chhupa banner bhi khaali
   `innerHTML=''` baar-baar likhta tha. Fix: wahi candidate +
   wahi bhasha ho to render chup; bhasha badle to ek render.
   bfcache `pageshow` aur wahi-bhasha apply par bhi chup.
2. **Validate card khula ho aur dobara validate karo** — card wahi
   result dobara nahi likhta tha (sahi), par status
   "🔍 जाँच हो रही है…" par atka reh jaata tha (stale). Fix:
   `showCard` ab batata hai card likha gaya ya wahi tha; card
   pehle se khula ho to wahi result status mein ek baar aata hai,
   badla result card sunata hai aur status khaali saaf hota hai
   (duplicate nahi, stale bhi nahi). Pehli validate ka Wave 34
   vyavhaar waisa hi hai.
3. **Space-only jeet/haar text aur HUD label** — creator
   `endText.win = "   "` rakhe to jeet par status mein sirf space
   jaata tha: screen-reader ke liye jeet chup. Waisa hi
   space-only score/lives/timer label. Fix (`src/sim.js`):
   space-only = khaali, default text/label par giro. Asli custom
   text (aage-peeche space ke saath bhi) waisa hi rehta hai.
   Export player bhi yahi `sim.js` use karta hai, wahan bhi fix
   apne aap pahuncha.
4. **Dikhta tutorial bhasha badalne par purani bhasha mein atka**
   — template/tutorial steps Hindi mein khule hon aur bhasha
   English karo to baaki UI badal jaata tha, tutorial nahi.
   Fix: dikhta tutorial yaad rakho, `applyLang` par nayi bhasha
   mein ek baar phir banao (wahi bhasha par koi write nahi).
5. **Wahi bhasha dobara apply par backup banner / win-share
   dobara render** — `applyLang` bina shart force-render karta
   tha. Fix: sirf asal bhasha-badlaav par re-render; bhasha
   badle to ek render nayi bhasha mein (pehle jaisa).
6. **Export player card guard gayab tha** — app mein Task 232 ka
   same-card guard tha, export runtime ke `showCard` mein nahi;
   `hideCard` khaali card bhi har restart par saaf likhta tha.
   Fix: dono guard export mein bhi.
7. **`setLiveText` undefined suraksha** — koi caller kabhi
   `undefined` de to live region mein "undefined" announce hota.
   Ab `null`/`undefined` khaali text banta hai.

## Kinare jo sahi nikle (test se pin)

- Play HUD 60 frame jeet/haar par: end text **ek** write,
  win-share **ek** render; haar par win-share nahi; edit wapas
  aane par haar text stale nahi.
- Bhasha edit/play dono mein: status/HUD, palette hint, pan
  hint, rule-preview har ek **ek** write nayi bhasha mein; wahi
  bhasha dobara apply par **shunya** write.
- Keyboard tez badlaav: 40 key = 40 write, lagataar duplicate
  nahi. Wahi announcement lagataar dobara chup rehta hai (ek hi
  text dobara wala niyam — jaise teen baar Ctrl+Z par
  "वापस किया" ek baar), beech mein doosri announcement aaye to
  phir sunta hai. Play mode mein editor keyboard announcement
  HUD mein nahi ghusta, help card nahi khulta.
- Khaali text: pan hint band hone par khaali **ek** baar, dobara
  band chup, phir on karne par wahi hint phir announce hota hai.
  HUD ke teeno hisse band hon to status ek baar khaali, frame
  spam nahi, jeet phir bhi sunti hai.
- Tez HUD badlaav: score/timer ka har asal badlaav ek write,
  wahi value par shunya, lagataar duplicate kabhi nahi.
- Validate tez triple-click: ek jaanch, ek "जाँच" write, ek
  card write.

## Seemaein (honest)

- Khula card (help / validate / signboard / onboarding tour)
  bhasha badalne par purani bhasha mein rehta hai jab tak band
  karke dobara na kholo. Status/HUD/hint/preview/tutorial/
  banner/prompt badal jaate hain; card nahi. Ye jaana-boojha
  seema hai, fix nahi hua.
- Jeet par status end-text aur win-share prompt dono polite
  live region ek hi frame mein badalte hain — asal screen-reader
  kis kram mein sunayega, UNTESTED hai.
- Tez distinct HUD badlaav (har coin/second) har baar likhta
  hai; polite region ko screen-reader kitna jodta/chhodta hai,
  UNTESTED hai.
- Export card guard source-assert se pin hai; export runtime ko
  fake-DOM mein chala kar write-count nahi gina gaya.

## Test

`test/hud-live-text-more.test.mjs` — 18 naye test, sab pass.
Relevant purane test (hud-aria-live-editor, a11y,
accessibility-audit, app, draft-recovery, backup-reminder,
editor-keys, keyboard-editor-full, i18n, hindi-copy,
hindi-copy-guard, gameplay, session, sim, sim-hardening,
wave9-depth, win-share-prompt, exporter, export-win-lose-copy,
export-play-sim, export-door-more, templates, tutorial-levels,
signboard) — 317 pass, 0 fail.

Board numbers / README / index / strings board line / LEDGER /
CHANGELOG / sw.js nahi chhue — coordinator integrate karega.
Push nahi kiya.
