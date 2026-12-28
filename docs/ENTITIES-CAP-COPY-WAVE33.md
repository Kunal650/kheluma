# Entities Cap Copy — Wave 33 Task 226

Sach pehle: Kheluma ke users **0** hain, revenue **₹0** hai, pilot
gate **0/10** hai, aur **real phone par ye sab UNTESTED hai** —
asal screen-reader (TalkBack/VoiceOver) par announcement bhi
UNTESTED hai. Ye jaanch code padhkar + Node test
(`test/entities-cap-copy.test.mjs`, fake-DOM boot sim) se ki gayi
hai. Wave 32 Task 224 mein `MAX_ENTITIES = 2000` cap + status
message laga tha (`docs/EDITOR-MEMORY-LEAK-AUDIT.md`); is task
mein usi message ki copy, number, screen-reader raasta aur cap ke
kinare (1999/2000/2001) jaanche gaye.

Test result: **naye 10 test, 10 pass** (`node --test
test/entities-cap-copy.test.mjs`) aur **hindi-copy-guard 15 test,
15 pass**. Poora suite coordinator chalata hai, is task mein nahi
chalaya gaya.

## Asal bug mile aur FIX hue (2)

### A. Keyboard par cap ki wajah kabhi dikhti hi nahi thi — jhootha "रखा" jaata tha

Pointer raaste par cap status sahi dikhta tha, par keyboard
raaste par nahi. `src/app.js` keydown handler mein cap par
`pendingStatus` set hota, `draw()` use status mein dikhata, aur
uske turant baad announcement wali line status ko overwrite kar
deti thi. Announcement hamesha "चीज़ रखा" kehta hai, chahe place
mana hua ho. Probe (fix se pehle): cap (2000) par coin chuna,
Shift+Enter dabaya — entities 2000 hi rahe (place mana), par
status bana **"सिक्का रखा, कॉलम 1, पंक्ति 1"**. Matlab keyboard
creator ko wajah kabhi milti hi nahi thi, aur screen-reader ko
jhoothi safalta sunai deti thi. 2001 par start ke saath bhi wahi
("शुरुआत रखा", jabki start mana hua tha).

Fix: cap ki wajah `capStatus` mein rakhi jaati hai aur draw ke
baad announcement se upar wahi aakhri status banti hai. Safal
place par announcement pehle jaisa hi hai — cap par start
badalna asal mein safal hota hai (net count wahi), wahan
"शुरुआत रखा" sach hai aur waisa hi rehta hai (test pin).

### B. Copy mein seema ka number hi nahi tha

Purani copy teeno bhasha mein saaf thi aur action batati thi,
par seema kitni hai ye nahi batati thi:

- hi: "बहुत ज़्यादा चीज़ें रखी हैं — कुछ चीज़ें हटाओ।"
- en: "Too many things are placed — remove some of them."
- hinglish: "Bahut zyada cheezein rakhi hain — kuch cheezein hatao."

Nayi copy (error-messages + validator, dono table ek jaisi):

- hi: "एक लेवल में ज़्यादा से ज़्यादा 2000 चीज़ें रह सकती हैं — कुछ चीज़ें हटाओ।"
- en: "A level can hold at most 2000 things — remove some of them."
- hinglish: "Ek level me zyada se zyada 2000 cheezein reh sakti hain — kuch cheezein hatao."

Wording jaan-boojh kar aisi hai jo cap par (=2000, place mana)
aur cap ke upar (>2000, import/validate fail) dono par sach ho —
"2000 से ज़्यादा हैं" cap par jhooth hota. Number 2000 schema ke
`MAX_ENTITIES` ke barabar hai; test pin karta hai ki copy ka
ekmatra number wahi ho aur dono table ki copy drift na kare.
Action teeno mein saaf hai: kuch cheezein hatao / remove some.
Tool ka naam (मिटाओ / Shift+E) copy mein nahi joda gaya kyunki
yehi line import-fail par bhi dikhti hai jahan editor ka tool
saamne nahi hota — ye jaana-boojha faisla hai.

## Kya jaancha aur sahi mila

### Kinare 1999 / 2000 / 2001 (naapkar)
- **1999**: coin place safal, kul 2000, game valid; agla place
  mana, count 2000 hi. Pointer par aakhri safal place par cap
  copy nahi dikhti, agle tap par dikhti hai.
- **2000**: naya coin mana (count wahi, undo history bhi nahi
  badhti), game valid. Start badalna safal (purane ki jagah,
  kul 2000, ek hi start). Ek cheez hatao to place phir chalta
  hai — copy ka action asal mein kaam karta hai.
- **2001** (sirf bahar se aaye/hostile game mein sambhav, editor
  khud yahan nahi pahunchata): `validateGame`
  `TOO_MANY_ENTITIES` deta hai; coin aur start dono mana jab tak
  count ghatao nahi (start badalne se kul 2001 hi rehta, ab bhi
  invalid). Do hataane par 1999, start chalta hai, validate
  saaf.
- Dobara tap (pointer, cap par): status mein wahi wajah phir
  rehti hai, gayab nahi hoti.

### Teeno bhasha end-to-end
Boot sim mein `kheluma-lang` hi/en/hinglish teeno par pointer
tap aur keyboard Shift+Enter dono cap par exact wahi copy status
mein laaye jo `formatErrors([{code:'TOO_MANY_ENTITIES'}], lang)`
deta hai. Hindi mein Devanagari hai, en/hinglish mein nahi,
teeno copy ek doosre se alag hain, hindi-copy-guard pass hai.

### Screen-reader / announcement raasta
Cap copy `#status` element mein jaati hai, jo index.html mein
`<p id="status" role="status" aria-live="polite">` hai — matlab
status badalne par live region se announcement ka raasta bana
hua hai (static check test mein pin). Fix A ke baad keyboard par
bhi aakhri status wajah hi hai, jhootha "रखा" nahi. Asal
screen-reader par sunai dena **UNTESTED** hai — khaas taur par
dobara tap par jab status text bilkul wahi rehta hai, kuch
screen-reader wahi text dobara nahi bolte; ye asal device par
hi pata chalega.

## Bache hue risk / UNTESTED

- **Real phone UNTESTED**: asal tap, asal screen-reader, lambe
  session mein 2000 cheezon tak asal mein pahunchna — kuch
  asal device par nahi jaancha gaya. Fake-DOM sim sirf status
  text aur count prove karta hai.
- Pointer raaste par ek purana generic vyavhaar chhua nahi gaya:
  cap tap ke baad `queueAutosave()` chalta hai, aur agar draft
  save fail ho (storage bhara/band) to draft-warning
  `pendingStatus` ko overwrite kar sakti hai — cap ki wajah ki
  jagah "ड्राफ्ट सेव नहीं हुआ" dikhega. Ye sirf cap + storage-fail
  ek saath hone par hai, aur draft warning bhi asal chetaavni
  hai, isliye is task mein priority nahi badli gayi. Keyboard
  raaste par fix A ke baad cap wajah hi aakhri status rehti hai.
- Copy mein tool ka naam nahi hai (upar wajah di hai); pilot
  mein creator "हटाओ" sunkar मिटाओ tool dhoondh paata hai ya
  nahi, ye asal pilot mein hi pata chalega (gate abhi 0/10).

## Files badli

- `src/app.js` — keyboard keydown: cap wajah announcement se
  upar (fix A).
- `src/error-messages.js` — `TOO_MANY_ENTITIES` copy mein seema
  number 2000 (fix B).
- `src/validator.js` — wahi copy, error-messages se ek jaisi.
- `test/entities-cap-copy.test.mjs` — naya, 10 test.
- `docs/ENTITIES-CAP-COPY-WAVE33.md` — ye file.

Board/README/LEDGER/push-staging number nahi badle gaye, push
nahi kiya gaya. Koi fake claim/contact/price nahi joda gaya.
