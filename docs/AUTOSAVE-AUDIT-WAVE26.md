# Autosave Dobara Jaanch — Wave 26 Task 192

Sach pehle: Kheluma ke users **0** hain, revenue **₹0** hai, pilot gate
**0/10** hai, aur **real phone par ye sab UNTESTED hai**. Ye jaanch
code + Node test (`test/autosave-wave26.test.mjs`, dheema fake store /
Map adapter) par based hai — asli browser, asli IndexedDB, asli phone
crash/tab-kill par kuch prove nahi hua.

Wave 25 ke 4 fix (adoptGame autosave-id reset, undo history clear,
quota par stale draft hata, memory-fallback Hindi chetaavni) ke baad
bache edge cases jaanche gaye: rapid edits/debounce, tab
close/reload recovery, multiple projects, corrupted draft, storage
quota, draft banner restore/discard. **8 asal bug mile, sab fix hue**
(15 naye test, sambandhit purane test milakar 107 tests pass).

## Mile bug aur fix

### A. Save chalte hue naya edit latka rehta tha (sabse gambheer)
`app.js` har edit par `schedule()` ke turant baad `flush()` karta hai.
Save chal raha ho aur naya edit aaye to `flush()` sirf purani promise
lauta deta tha — aur naye edit ka debounce timer bhi saaf kar chuka
tha. Matlab "सेव हो गया ✓" dikhta, par aakhri edit save hi nahi hota
tha jab tak agla edit ya pagehide na aaye; tab kill ho to woh edit
IndexedDB mein nahi, sirf draft banner se milta.
**Fix (`src/storage.js`):** flight ke dauraan pending edit ho to
`flush()` chain karta hai — flight khatam hote hi (fail ho tab bhi)
pending edit khud save hota hai.

### B/G. Game badalna save chalte hue — Wave 25 overwrite race se wapas
`adoptGame`/`reset()` ya `schedule({id})` save chalte hue ho to purani
save complete hokar apni id naye game par laga deti thi. Agla edit
purane project ko overwrite kar deta — bilkul Wave 25 BUG 1, bas race
ki khidki mein. Fail hui purani save reset ke baad pending bankar nayi
id par save ho jaati thi (purana game naye project ki jagah).
**Fix:** identity epoch — reset/id-switch ke baad purani flight ki
id/lastError/pending-restore nayi identity ko chhuti nahi. Saath mein
`adoptGame` ab pending/failed edit ko reset se pehle save ki koshish
karta hai (pehle project badalte hi fail wala kaam chup-chaap mit
jaata tha), aur `queueAutosave` ka purana completion naye game ke
draft/tab-conflict par purani id nahi lagata; indicator sirf aakhri
queue ka result dikhata hai.

### C/F. cancel aur lastError ki purani halat
`cancel()` ke baad fail hui save pending bankar wapas aa jaati thi
(cancel matlab cancel nahi tha). `reset()` purana `lastError` saaf
nahi karta tha — pagehide bina wajah "unsaved" samajhta aur agle open
par bewajah banner aata tha. Dono fix.

### D. Banner ka faisla baaki, maker edit kar de — crash draft gaya
Banner dikhte hue ek paint `noteDraft` se crash wale adhure kaam ko
overwrite kar deta tha; phir crash ho to asal kaam gaya, aur
"छोड़ दो" dabane se naye edit ka draft bhi ud jaata tha.
**Fix (`src/draft-recovery.js` + `app.js`):** faisla baaki ho to
`noteDraft` crash draft ko chhuta nahi (naya kaam is beech IndexedDB
autosave se bachta hai). "वापस लाओ" par `acceptDraft()`, "छोड़ दो"
ke baad chalu kaam draft mein likh diya jaata hai. Quota warning is
jaan-boojhkar-roki halat par nahi dikhti, aur warning ab jhootha
"jagah bhar gayi" daava bhi nahi karti (invalid game par bhi wahi
message aata tha).

### E. Kharab/lambi projectId wala draft pending-forever
Draft mein bahut lambi `projectId` ho to restore par har autosave
`BAD_ID` se fail hota, edit hamesha pending rehta. Ab aisi id
chhodkar draft naya project bankar save hota hai — duplicate chalega,
kaam nahi jayega. `schedule({id})`/`reset(id)` par bhi wahi niyam.

### Chhote fix
- **bfcache resume:** `pageshow` par `begin()` dobara jaanch karke
  apne hi draft ko crash draft bana sakta tha ya saaf-exit draft uda
  sakta tha. Ab wahi session resume hota hai (wahi candidate,
  heartbeat taaza); saaf exit ke baad hi naya session jaanchta hai.
  App banner bhi taaza karta hai.
- **Tab chhupna:** `visibilitychange` hidden par pending save bhej
  diya jaata hai — phone browser background tab ko bina `pagehide`
  mare to bhi aakhri edit IndexedDB tak pahunche.
- **Naya game duplicate:** "naya game" purane game ko bina id save
  karke har baar duplicate copy banata tha; ab wahi project update
  hota hai.

## Jaancha, bug nahi mila
- Rapid edits debounce (flight na ho): latest edit ek save mein —
  pehle se test tha, ab bhi pass.
- Corrupt draft (toota JSON/schema-galti): banner nahi, draft saaf,
  editor nahi girta (Wave 25 se).
- Quota fail: edit pending, Hindi `lastError`, retry save — pass.
- Saaf exit par banner kabhi nahi; unsaved par banner — pass.
- Multiple projects: id reuse, duplicate nahi; cap 50 par Hindi
  reject, kuch chup-chaap delete nahi — pass.

## Bachi seemayein (sach, daava nahi)
- **Draft ek hi slot hai.** Do tab ek saath hon to aakhri likhne wala
  jeet-ta hai; doosre tab ka banner/discard pehle tab ke draft ko
  chhu sakta hai. Tab-conflict chetaavni hai, lock nahi.
- **Banner faisla baaki ho to naye kaam ka draft copy nahi banta**
  (crash draft surakshit rakhne ki keemat). Naya kaam IndexedDB
  autosave se bachta hai; woh bhi fail ho (quota) aur crash ho jaye
  to naya kaam ja sakta hai — banner purana draft dikhayega.
- **Adopt se pehle pending flush fail ho** (quota) to woh edit phir
  bhi ja sakta hai; draft naye game se overwrite ho jaata hai.
- **Invalid game** (jaise start hata diya) draft mein nahi jaata;
  banner purani valid halat dikhayega. Corrupt draft chup-chaap
  delete hota hai, Hindi notice nahi milta.
- **Har edit turant flush hota hai** (debounce sirf timer raaste par
  hai) — crash-safety ke liye rakha hai, par kamzor phone par har
  keyboard-paint ek IndexedDB write + draft JSON hai; asal phone
  par iski keemat UNTESTED hai.
- Memory fallback (IndexedDB na khule) par kaam reload nahi bachta;
  Hindi chetaavni Wave 25 se hai, par backup hi asal bachat hai.

Phir se: users 0, revenue ₹0, pilot 0/10, real phone UNTESTED.
Board/ledger/README numbers is task mein nahi badle gaye.
