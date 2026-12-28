# HUD aria-live editor jaanch (Task 232)

Wave 33 mein export HUD ka bug fix hua tha: exported game ka
`draw()` har frame `aria-live` status mein wahi text dobara likhta
tha, screen reader spam ka khatra tha. Is task mein editor/play
side ki wahi jaanch hui — aur wahi bug wahan bhi mila, kuch aur
duplicate-announcement raaston ke saath.

**Sach pehle:** real screen-reader (TalkBack / VoiceOver / NVDA)
par ye abhi bhi **UNTESTED** hai. Yahan sirf fake-DOM mein asal
`textContent`/`innerHTML` writes gine gaye hain
(`test/hud-aria-live-editor.test.mjs`, 11 test — purane code par
11/11 fail, fix ke baad 11/11 pass). Users 0, revenue ₹0.

## Mile hue bug (sab FIXED)

| # | Jagah | Bug |
|---|-------|-----|
| A | `src/app.js` `draw()` | Bina guard `status.textContent = …` — play frame loop har rAF `draw()` bulata hai, wahi HUD text ~60 baar/second aria-live region mein. Edit mein pointermove drag/pinch/pan par wahi edit-label baar-baar. |
| B | Keyboard editor (`canvas keydown`) | `draw()` pehle edit-label likhta tha, phir announcement — har key par do announcement. |
| C | Validate | Result `status` ki pehli line **aur** aria-live card dono mein — wahi baat do baar sunti thi. |
| D | `src/save-indicator.js` `applySaveIndicator` | Har edit par wahi "सेव हो गया" dobara likha jaata tha. |
| E | Palette hint, pan hint, rule-preview, feedback-status, share-card caption | Wahi text bina guard dobara (tool dobara dabao, `applyLang`, param input ki baarish, wahi error dobara). |
| F | `src/tab-conflict.js` `applyTabConflictWarning` | `applyLang` bina badlaav ke bhi wahi warning dobara likhta tha. |
| G | `showCard`, tutorial, backup banner | Wahi card/tutorial/banner khula hote hue dobara render — duplicate announcement (card par duplicate dismiss listener bhi). |

## Fix

- `src/app.js` mein ek hi raasta: `setLiveText(node, text)` /
  `setStatus(text)` — aria-live text **sirf badlaav par** likho.
  Saare status writes (draw, error, share append samet) isi se
  jaate hain; source test pin karta hai ki bina-guard
  `status.textContent =` kahin baaki nahi.
- Keyboard announcement `pendingStatus` se `draw()` mein ek hi
  write mein jaata hai (cap wajah Task 226 waisi hi aakhri rehti
  hai). Kinare par wahi announcement dobara dabane se nahi sunta.
- Validate result sirf card (aria-live dialog) sunata hai. Card
  band hote hi `hideCard()` → `draw()` status ko edit-label/HUD
  par wapas le aata hai, "जाँच हो रही है…" stale nahi rehta. Jo
  caller turant khud draw/pending karta hai woh `hideCard(false)`
  deta hai taaki beech wala label na sune.
- `applySaveIndicator` / `applyTabConflictWarning` mein wahi-text
  guard. `showCard` wahi khula card dobara nahi likhta; tutorial
  wahi HTML dobara nahi; backup banner dikh raha ho to dobara
  render nahi (bhasha badle to `applyLang` force se naya text).

## Jaanche gaye region, bug nahi mila

- Export HUD (`src/exporter.js`): Wave 33 guard barkaraar, test
  pin karta hai.
- Draft banner, update banner, win-share prompt: sirf state
  badlaav / bhasha badlaav par render hote hain (win-share ek
  session mein ek baar offer hota hai) — wahi text dobara nahi.
- Loading skeleton: ek baar chhupta hai, text dobara nahi likhta.
- Tab-conflict heartbeat: `onConflictChange` sirf badlaav par
  fire hota hai; upar wala guard `applyLang` wala raasta bhi
  band karta hai.

## Baaki jaani hui seema (fix nahi, sach)

- **Timer har second:** HUD text mein `⏱` countdown hai, to play
  mein text sach mein har second badalta hai aur polite region
  use suna sakta hai. Visual HUD aur live region ek hi node hai;
  timer-only badlaav rokne se dikhne wala timer bhi rukega.
  Alag visually-hidden live region iska asal ilaaj hai — bada
  badlaav, is task ke scope se bahar, coordinator ka faisla.
  Score/lives badlaav sunna jaan-boojh kar rakha hai (khel ki
  khabar hai).
- **Boot par announcement ki bheed:** skeleton, status aur tour
  card teeno alag text hain — duplicate nahi, par ek saath aa
  sakte hain. Real screen-reader par UNTESTED.
- Rule-preview param typing par har **badlaav** sunata hai
  (duplicate band hai, badlaav jaan-boojh kar hai).
- Service-worker cache version bump coordinator ka kaam hai
  (is task mein `sw.js` nahi chhua).

## Test

`test/hud-aria-live-editor.test.mjs` — write-counting fake DOM:
edit draw/drag duplicate nahi, play 90 frame mein writes sirf
timer badlaav par (≤3), keyboard ek key = ek write + kinara
duplicate nahi, validate result sirf card mein, hint/preview/
feedback/rename duplicate nahi, save/tab-conflict applier guard,
backup banner dobara render nahi, source audit.
`test/validate-progress.test.js` naye contract par update hua
(result status-line ki jagah card-only pin).
