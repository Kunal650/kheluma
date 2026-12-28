# Editor Galti Recovery Audit — Wave 25 Task 187

Sach pehle: Kheluma ke users **0** hain, revenue **₹0** hai, pilot gate
**0/10** hai, aur **real phone par ye sab UNTESTED hai**. Ye audit sirf
code + Node test (`test/editor-error-recovery.test.mjs`, fake-DOM /
memory fallback / Map adapter) par based hai — asli browser, asli
IndexedDB, asli phone crash par kuch bhi prove nahi hua.

Har galti par do sawaal jaanche gaye: (1) user ka kaam bachta hai ya
nahi? (2) Hindi error message milta hai ya nahi?

Test result (audit ke samay): **29 test, 24 pass, 5 FAIL** — fail wale
asal bug the. **Wave 25 coordinator ne chaaro bug fix kiye** aur test
ab `FIXED Wave 25:` naam se 29/29 pass hain.

## Kya safe hai (test se prove)

### Crash / corrupt draft (`src/draft-recovery.js`)
- Crash (flag `open` + draft) par agle open mein Hindi banner aata hai
  ("पिछली बार खेलुमा अचानक बंद हो गया था…"), draft ka game + projectId
  sahi wapas milta hai.
- Saaf exit par banner kabhi nahi; purana draft hata diya jaata hai,
  taaki baad ke crash mein purana kaam galti se wapas na aaye.
- Band hote waqt unsaved ho (`pending` / save chal raha / `lastError`)
  to saaf-exit nishan nahi lagta — banner aayega. Ye wiring app.js
  `pagehide` (line ~248) mein sahi hai.
- Corrupt draft (toota JSON ya schema-galti wala game) editor mein
  kabhi nahi ghusta, crash nahi hota, draft saaf ho jaata hai.
- Flag kharab/gayab ho tab bhi sahi draft par banner aata hai.

### Galat JSON import (`src/transfer.js`, `src/error-messages.js`)
- Toota JSON / array / string / khaali file: `game: null`, maujooda
  editor ka kaam bilkul nahi badalta, status par Hindi message milta
  hai (`formatErrors`).
- Bahut badi file parse se pehle `TOO_LARGE` se rukti hai, Hindi
  message ke saath. `__proto__` jaisi hostile key sanitise hoti hai,
  prototype pollute nahi hota.
- Sahi export → import round-trip kaam jaisa tha waisa wapas laata hai.

### Do-tab conflict (`src/tab-conflict.js`)
- Ek hi game do tab mein khula ho to dono tab ko Hindi chetaavni
  milti hai (banner + aria-label dono Hindi). Alag game par jhoothi
  chetaavni nahi aati.
- Tab band hote hi chetaavni hat jaati hai.

### Quota / limit (`src/storage.js`)
- Har storage error code par Hindi message maujood hai
  (`STORAGE_ERROR_MESSAGES` + `error-messages.js`), quota wala saaf
  bolta hai: "फ़ोन/ब्राउज़र में जगह भर गई है — कुछ पुराने गेम हटाओ…".
- Project limit (50) par naya project Hindi message ke saath reject
  hota hai; kuch chup-chaap delete nahi hota; purane project update
  hote rehte hain.

### Undo ke baad redo (`src/editor.js` diff-undo)
- Paint, flood-fill, entity place, resize — undo ke baad redo sab
  sahi wapas laata hai.
- Khaali history par undo/redo `false` deta hai, crash nahi, game
  nahi badalta.

### Autosave fail (`src/storage.js` autosaver + `src/save-indicator.js`)
- Save fail (quota) par edit **pending rehta hai**, `lastError.hi`
  mein Hindi wajah milti hai, save indicator wahi Hindi line dikhata
  hai, aur retry par save ho jaata hai.
- Fail hote save ke beech naya edit aaye to naya edit pending rehta
  hai — purana fail use nahi khaata.
- Corrupt project record baaki games ko nahi girata: list mein
  "⚠️ खराब गेम — खुल नहीं पाया" bankar dikhta hai, load `null` deta
  hai (crash nahi), rename par Hindi `CORRUPT_PROJECT` milta hai, aur
  usi id par save karke repair ho jaata hai.
- Memory fallback jhooth nahi bolta: `store.backend === 'memory'`
  sach report hota hai.
- Backup reminder edit ke baad Hindi mein yaad dilata hai, backup ke
  baad chup ho jaata hai, aur storage fail par `persisted: false`
  sach bolta hai.

## Kya kamzor hai / bug hai (5 failing test mile the — Wave 25 coordinator ne chaaro bug fix kiye: adoptGame autosave-id reset + history clear, quota par stale draft hata, memory-fallback Hindi chetaavni; test ab FIXED naam se pass hain)

### BUG 1 (sabse gambheer): import / project-load ke baad purana project overwrite
`app.js` mein autosaver ek project id yaad rakhta hai. Import
(line ~473 `editor.game = result.game`, phir `queueAutosave()` bina
id), doosra project kholna (line ~262, autosaver ki id update nahi
hoti), naya game (line ~720), template/remix (line ~963/1210/1267) —
in sab ke baad agla autosave **purani id par** save karta hai. Matlab:
purana game chup-chaap mit jaata hai, koi Hindi chetaavni nahi.
Test mein prove: import ke baad project list mein sirf 1 game bacha
("Import Wala"), "Purana Game" gaya; B kholkar edit karne par A ki
jagah bhi B aa gaya. Draft bhi usi waqt overwrite hota hai, to
recovery se bhi purana kaam wapas nahi milega.
**Fix sujhaav (coordinator):** game wholesale badalne wali har jagah
autosaver ki id reset/set karo (import/new/template/remix par nayi
id, project-load par usi project ki id, draft-restore par
`draft.projectId` — restore wala pehle se sahi hai).

### BUG 2: import/load ke baad undo purane game par le jaata hai
`editor.game` wholesale badalta hai par undo/redo stack saaf nahi
hota. Undo dabate hi purana game screen par aa jaata hai aur
`queueAutosave()` use save bhi kar deta hai; redo se import wala game
kabhi wapas nahi aata (history entry apne purane game se bandha hai).
User ke liye ye "mera import kiya game gaya" jaisa lagega.
**Fix sujhaav:** wholesale replace par undo/redo stack saaf karo
(ya replace ko ek undoable step banao jisme dono game bachein).

### BUG 3: quota full par purana stale draft banner mein aata hai
localStorage quota full ho to `noteDraft()` `false` deta hai, par
purana draft waisa ka waisa pada rehta hai. Agle open par banner usi
purane draft ko "तुम्हारा अधूरा काम बचा है" bolkar dikhata hai — bina
bataye ki ye purana hai. User restore kare to naya save peeche ja
sakta hai. Upar se `app.js` line ~190 `noteDraft` ka return value
check hi nahi karta, to quota par user ko koi Hindi chetaavni nahi
milti ki draft band ho gaya hai.
**Fix sujhaav:** `noteDraft` fail ho to purana draft hatao (removeItem
quota par bhi aam taur par chalta hai) ya use stale mark karo; app
`false` par ek Hindi status dikhaye.

### BUG 4: memory fallback par user ko koi chetaavni nahi
IndexedDB na khule (private mode / blocked / purana browser) to store
memory par gir jaata hai aur `backend` sach bolta hai — par `app.js`
`store.backend` kabhi padhta hi nahi. `storage.js` ka apna contract
hai ki caller warn karega; wiring gayab hai. User ko "सेव हो गया ✓"
dikhega, par reload par sab jayega. Draft (localStorage) kuch had tak
bacha sakta hai, par agar localStorage bhi band ho to kuch nahi
bachta aur pata bhi nahi chalta.
**Fix sujhaav:** boot par / pehle save par `backend === 'memory'` ho
to Hindi status: "सेव वाली जगह नहीं खुली — गेम सिर्फ़ इस बार के लिए
रहेगा, backup download कर लो।"

### Kamzoriyan jo test pass karte hue bhi sach hain
- **Corrupt draft chup-chaap delete hota hai.** Kaam gaya, par user ko
  koi Hindi notice nahi milta ki adhura kaam kharab ho gaya tha.
- **Invalid game draft mein nahi jaata.** Start hata do to game
  schema-invalid ho jaata hai; `noteDraft` `false` deta hai aur draft
  purani valid halat par atka rehta hai. Autosave bhi `INVALID_GAME`
  Hindi indicator deta hai (ye achha hai), par crash ho to aakhri
  edits draft se wapas nahi milenge aur banner purani halat dikhayega.
- **Do-tab chetaavni sirf chetaavni hai, lock nahi.** Dono tab save
  karte rahein to aakhri save jeet-ta hai, pehle tab ka edit mit
  jaata hai — koi merge, koi doosri copy nahi. Warning Hindi mein
  saaf hai, par baccha use padhega hi, ye guarantee nahi.
- **Draft key ek hi hai.** Doosra tab pehle tab ke draft ka banner
  dekh sakta hai; wahan "छोड़ दो" dabane se pehle tab ka draft bhi ud
  jaata hai. (Module mein ye seema pehle se likhi hai.)
- **Import file padhna fail ho to chup.** `app.js` line ~471
  `await file.text()` par try/catch nahi — file read fail ho to
  unhandled rejection, status par koi Hindi message nahi. Maujooda
  kaam surakshit rehta hai, bas user ko pata nahi chalta kya hua.
- **Undo ke baad naya edit redo saaf kar deta hai** — aam vyavhaar
  hai, par koi chetaavni nahi; galti se paint kar diya to redo gaya.
- **History stack mein junk entry ghus jaye to undo wahi atka rehta
  hai** (`stepHistory` junk ko hatata nahi, `false` deta hai) — app
  aisi entry banata nahi, isliye khatra kam hai, par purani history
  uske peeche band ho jaati hai.

## Nishkarsh

Recovery ki neev mazboot hai: crash-draft banner, corrupt record
isolation, autosave pending-retry, aur har bade error par Hindi
message — ye sab test se prove hain. Asli khatra galti ke baad ka
nahi, **game badalne ke baad ka hai**: import/load/new-game par
autosaver purani id par likhkar purana kaam mita deta hai (BUG 1), aur
undo bhi wahi purana game wapas laakar save kar deta hai (BUG 2). Ye
do fix pilot se pehle hone chahiye. Quota-stale-draft (BUG 3) aur
memory-fallback chetaavni (BUG 4) uske baad.

Phir se: users 0, revenue ₹0, pilot 0/10, real phone UNTESTED.
