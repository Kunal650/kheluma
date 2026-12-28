# Kheluma Novice Walkthrough Audit — pehli baar se publish tak

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ

Board: **Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 100/100,000 PASS**

Wave 5, Task 61. Ye ek **code-reading audit** hai: `index.html`,
`src/app.js`, `src/onboarding.js`, `src/landing.js`,
`docs/CREATOR-GUIDE.md` aur `docs/PILOT-RUNBOOK.md` padhkar likha gaya.
**Koi asal novice user abhi tak test nahi hua hai** (users 0, real phone
UNTESTED — dekho `docs/PILOT-RUNBOOK.md`), isliye neeche ke saare samay
**ESTIMATE (andaaza)** hain, naapa hua data nahi. Koi fake user data,
koi income/users ka daava is file mein nahi hai. Ye maker tool hai,
**play-and-earn nahi**.

## Method / tareeka

- Page ka asal order `index.html` se liya gaya: header/board → landing →
  templates → toolbar (mode/lang/mute/cb-toggle/undo/redo/tool/layer/tile)
  → entity palette → canvas → card (tour/validator/signboard) → status →
  validate/export/import/share/remix/HTML-export/projects toolbar →
  rules → pilot feedback → touch controls → help text.
- Har step ke tap/click gine gaye happy path par (sab kuch pehli baar
  sahi ho). Scroll alag se likha hai kyunki phone par wahi sabse bada
  chhupa kharcha hai.
- Samay ESTIMATE hai: padhna + sochna + tap, ek pehli-baar wale maker
  ke liye. Asal samay pilot mein naapa jaayega, yahan nahi.

## Step-by-step: first visit → publish (share link)

| # | Step (asal UI) | Tap/click | Scroll | Samay ESTIMATE |
| --- | --- | --- | --- | --- |
| 1 | Link kholo, page load (landing + templates upar dikhte hain) | 0 | 0 | 0.5–1 min (network par nirbhar) |
| 2 | First-run tour: 6 kadam (`src/onboarding.js`). Ya to 5× आगे + हो गया, ya 1× छोड़ो | 6 ya 1 | Card canvas ke **neeche** hai — pehle wahan tak scroll | 0.2–1.5 min |
| 3 | Template chuno: 3 cards (बारिश वाली गली easy, हवेली से भागो medium, बाज़ार सिक्का-दौड़ hard), har card par 2 button (इस्तेमाल करो / रीमिक्स) | 1 | Thoda | 0.5–1 min |
| 4 | Tutorial steps padho (template chunne par card ke neeche khulta hai) | 0 | Thoda | 0.5–1 min |
| 5 | Toolbar/palette se tool + tile/चीज़ chuno, canvas par tap/drag karke apna badlav karo (kam se kam kuch tiles + 1–2 चीज़ें) | 10–30 | Canvas tak scroll; tool badalne par wapas upar | 2–5 min |
| 6 | (Optional) Ek rule card: जब chuno, तो chuno, param bharo, नियम जोड़ो — page ke neeche rules section mein | 3–5 | Canvas se neeche lamba scroll | 1–2 min |
| 7 | 🔍 जाँचो dabao, card padho, band karo | 2 | Validate button canvas ke neeche wali toolbar mein | 0.5–1 min |
| 8 | ▶ खेलो dabakar khud khelo, phir ✏️ बनाओ par wapas | 2 + khelna | Phone touch buttons feedback section ke **baad**, sabse neeche — canvas screen se bahar | 1–2 min |
| 9 | 🔗 साझा करो dabao: link copy hota hai, link box + QR dikhta hai | 1 | Share toolbar tak wapas upar | 0.2–0.5 min |
| 10 | Link dost ko bhejo (app ke bahar paste/share) | 2–4 (bahar) | — | 0.5 min |

**Kul ESTIMATE: lagbhag 7–15 minute** pehli baar, template se shuru
karke, bina atke. Sirf in-app tap ginne par happy path karib
**25–45 tap** hai (tour skip karne par 5 kam). Bina template ke demo
level badalna isse chhota pad sakta hai; khaali level banana isse lamba
— aur khaali/naya game shuru karne ka button UI mein hai hi nahi
(neeche friction F6).

Publish ka dusra raasta **⬇ HTML गेम निकालो** hai: 1 tap, ek offline
file download. Dhyaan: ye tabhi chalta hai jab page server se khula ho;
`file://` par khule page se export fail hota hai (message aata hai).

Share-link se aane wala dost (landing): link khulte hi game **play mode**
mein khulta hai, tour nahi dikhta, aur ♻️ रीमिक्स button se apni copy
banti hai (`src/landing.js` — play first, edit sirf remix se). Ye raasta
chhota hai: 0 tap mein khel shuru, 1 tap mein remix.

## Friction list (severity ke saath)

Severity: **HIGH** = pehla publish ruk sakta hai ya novice galat jagah
atak sakta hai · **MEDIUM** = dheera/confusing, par raasta mil jaata hai ·
**LOW** = chhoti khij.

### HIGH

- **F1. Touch buttons sabse neeche hain.** `index.html` mein `#touch`
  rules + pilot feedback ke baad aata hai. ▶ खेलो dabane ke baad phone
  par canvas aur touch buttons ek saath screen par nahi aate — khelne
  ke liye neeche scroll karo to canvas gayab. Pilot runbook ka
  real-phone check yahi parakhega. *Fix bada hai (layout) — recommend,
  is task mein nahi kiya. Docs/tour mein scroll ki chetaavni jodi gayi.*
- **F2. Tour card canvas ke neeche khulta hai, target highlight nahi
  hota.** Tour `#card` mein render hota hai (canvas ke baad), aur
  `src/app.js` `data-target` par scroll/highlight nahi karta. Pehli
  baar wala upar landing/templates dekhta hai; tour neeche chhupa reh
  sakta hai, aur "ye button" wali baat bina dikhe padhni padti hai.
  *Fix bada hai (scroll/highlight wiring) — recommend. Tour ki copy mein
  "card neeche hai, scroll karo" joda gaya (chhota fix, kiya gaya).*
- **F3. Canvas par poora level ek saath: phone par tile bahut chhoti.**
  Canvas 1024×448 hai, edit camera `{x:0,y:0}` par fixed, zoom/pan nahi.
  360px phone par 32-tile chauda level matlab ek tile karib 11px —
  sahi jagah tap karna mushkil, galat tile aam. Undo hai, par har galti
  samay khaati hai. *Fix bada hai (zoom/pan) — recommend.*
- **F4. Guide purani thi: jo feature hai, use "aa raha hai" likha tha.**
  `docs/CREATOR-GUIDE.md` templates/share/remix/HTML export ko "agar
  button na dikhe / naye build mein" kehta tha, jabki sab `index.html` +
  `src/app.js` mein wired hain. Novice button dhoondhne ke bajaye JSON
  wale lambe raaste par ja sakta tha. *Fix docs mein kiya gaya (Task 68).*
- **F5. Guide ka signboard daava galat tha.** Guide kehta tha "signboard
  par apna sandesh likh sakte ho", par naye बोर्ड ke liye text likhne ka
  koi UI nahi hai (`placeEntity` bina props ke rakhta hai; sirf
  template/demo ke board mein pehle se sandesh hai). Apna sandesh abhi
  rule card ke "संदेश दिखाओ" se aata hai. *Guide sach karke likha gaya;
  signboard text editor recommend (bada fix).*

### MEDIUM

- **F6. Naya khaali game / naam badalne ka button nahi.** `strings.js`
  mein `newGame` hai par UI mein button nahi; shuruaat hamesha demo
  level (edit mode mein khula) ya template se hoti hai, aur game ka naam
  badalne ka raasta nahi. Demo par galti se tap = demo badal gaya
  (autosave ho jaata hai). *Recommend: नया गेम + naam field (bada fix);
  guide mein sach likha gaya.*
- **F7. Template card par do milte-julte button.** "ये तैयार गेम
  इस्तेमाल करो" aur "♻️ रीमिक्स करो — अपनी कॉपी बनाओ" — dono apni copy
  banate hain, farq (naam par "(mera version)" suffix) novice ko samajh
  nahi aayega. Difficulty bhi angrezi mein raw (`easy/medium/hard`)
  dikhti hai. *Guide + tour copy mein "pehla button chuno" saaf kiya
  gaya; button label badalna recommend.*
- **F8. Toolbar lamba hai, palette hamesha khuli hai.** Canvas se pehle
  karib 16 toolbar button + 11 entity button dikhte hain, chahe tool
  रंगो hi kyun na ho. Pehli baar wala "shuru kahan se karun" mein atak
  sakta hai. *Recommend: palette sirf चीज़ रखो tool par dikhao (bada
  fix); tour copy mein order saaf kiya gaya.*
- **F9. Bhasha badalne par aadhi UI Hindi hi rehti hai.** `applyLang()`
  tool/layer/tile button, palette label, rules heading, feedback section
  aur help text nahi badalta. English/Hinglish chunne wala bhi रंगो/मिटाओ/
  परत Hindi mein dekhega. *Recommend: applyLang coverage (bada fix);
  guide mein seema sach likhi gayi.*
- **F10. चीज़ hatane ka touch raasta nahi.** मिटाओ sirf tile mitata hai;
  rakhi hui चीज़ (sikka/dushman/board) hatana sirf keyboard se hai
  (Shift+E, canvas focus karke). Phone par galat rakhi चीज़ wahi rehti
  hai. *Recommend: erase tool entity bhi hataye (bada fix); guide mein
  sach + keyboard raasta likha gaya.*
- **F11. Rule hatane/badlane ka button nahi.** नियम जोड़ो hai, list
  dikhti hai, par galat rule delete/edit nahi hota. *Recommend (bada
  fix); guide mein seema likhi gayi.*
- **F12. Error message raw code mein aate hain.** Import/share/rule/
  play-invalid par status mein `⚠️ CODE` jaisa text aata hai, Hindi
  samjhaya nahi jaata (validator isse behtar hai — uske message
  hi/en/hinglish mein hain). QR na bane to `QR: QR_TOO_LARGE` dikhta
  hai. *Recommend: code → Hindi line mapping (bada fix); guide mein QR
  wali sthiti samjhayi gayi.*
- **F13. Share ke baad native share sheet nahi khulti.** Link clipboard
  par copy hota hai + box/QR dikhta hai; WhatsApp par bhejne ke liye
  novice ko khud paste karna padta hai, aur copy fail ho to box se haath
  se copy. *Recommend: `navigator.share` jahan mile (bada fix); tour +
  guide copy mein "copy hota hai, paste karke bhejo" saaf kiya gaya.*

### LOW

- **F14. Save status mein backend ka naam dikhta hai** ("सेव हो गया
  (indexeddb)") — novice ke liye bekaar shabd. *Recommend copy fix
  (app.js — is task ke scope se bahar).*
- **F15. Board/ledger line pehle screen par hai** ("Users 0 · Revenue
  ₹0 · Ledger 90/100,000") — imaandaari ke liye sahi, par pehli baar
  wale ke liye bina matlab ki line hai. *Chhodo — honest board jaanboojh
  kar hai; number is task mein nahi chhue gaye.*
- **F16. Feedback form publish se pehle raaste mein padta hai** (rules ke
  baad, touch buttons se pehle) — novice use bharna zaroori samajh sakta
  hai. *Guide mein "ye optional hai, baad mein" likha gaya.*
- **F17. Help text sabse neeche hai**, jahan pehli baar wala sabse kam
  pahunchega. Keyboard editor ki madad (`?`) canvas focus maangti hai,
  jo kahin likha nahi tha. *Guide mein keyboard section joda gaya.*

## Top fixes — kya kiya, kya recommend

Is task mein **kiye gaye** chhote/safe fix (sirf docs + onboarding
strings; `app.js`/`index.html` structure nahi badla):

1. Guide sach ki gayi (F4, F5) aur QR/PWA/feedback/keyboard/cb-toggle/
   bhasha wale hisse jode gaye — `docs/CREATOR-GUIDE.md` (Task 68).
2. Tour copy: card neeche hai + scroll (F2), template ka pehla button
   (F7), phone touch buttons neeche hain (F1), share = link copy + QR +
   paste karke bhejo (F13) — teeno bhashaon mein, `src/onboarding.js`.
3. Guide mein kaam ke workaround: play ke baad touch buttons tak scroll,
   चीज़ hatane ka keyboard raasta, feedback optional hai (F1, F10, F16).

**Recommend** (bade fix, coordinator/boss ke faisle ke liye; is task
mein nahi kiye): touch controls canvas ke paas laana (F1), tour
scroll/highlight (F2), canvas zoom/pan (F3), signboard text editor (F5),
नया गेम + naam (F6), palette ko tool se jodna (F8), applyLang poora
karna (F9), erase se entity hatana (F10), rule delete (F11), error code
ki Hindi line (F12), native share sheet (F13).

## Sachi seema

Ye audit kagaz par hai. Asal novice kahan atkega, ye pilot session hi
batayega (`docs/PILOT-RUNBOOK.md`, 30-minute script). Upar ke samay
ESTIMATE hain — pilot ke naape samay se inhe badalna chahiye, in par
publish ka daava nahi karna chahiye.

## Wave 6 re-check (Task 80) — HIGH F1–F5 ka haal

Ye re-check bhi **code-reading** hai: `index.html`, `src/app.js`,
`styles.css` aur jude module (`src/zoom.js`, `src/onboarding.js`,
`src/landing.js`, `src/share.js`, `src/signboard.js`,
`src/save-indicator.js`) grep karke parakha gaya. **Real phone abhi
bhi UNTESTED hai, users 0 hain** — "FIXED-in-code" ka matlab hai fix
code mein wired dikha, ye nahi ki asal novice ke phone par naapa gaya.
Koi fake user data nahi; neeche ka tile-size hisaab (calculation) hai,
samay ka koi naya daava nahi.

Board: **Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 90/100,000 PASS**

| Friction | Status | Code mein saboot |
| --- | --- | --- |
| F1 Touch buttons sabse neeche | **FIXED-in-code** (Task 71) | `#touch` ab `index.html` mein canvas ke seedha baad hai (rules/feedback se pehle); `src/app.js` play par `body.playing` toggle karta hai aur `styles.css` mein `body.playing #touch` sticky-bottom hai, canvas height-cap ke saath (landscape mein aur sakht cap). Canvas + buttons ek screen par rakhne ka layout ab code mein hai — asal phone par fit/scroll pilot mein parakhna baaki hai. |
| F2 Tour card neeche, highlight nahi | **FIXED-in-code** (Task 73), ek caveat ke saath | `src/app.js` har tour step par `highlightTourTarget(doc, tour.current())` chalata hai; `src/onboarding.js` target par `.tour-highlight` class (styles.css mein outline) lagakar `scrollIntoView` karta hai, skip/finish par highlight saaf hota hai. Caveat: tour card (`#card`) ab bhi canvas ke neeche hi hai, to target tak scroll hone ke baad "आगे" button tak wapas scroll karna pad sakta hai — ye asal phone par UNTESTED hai, pilot mein dekhna hai. |
| F3 Tile bahut chhoti, zoom/pan nahi | **FIXED-in-code** (Task 72) | Toolbar mein बड़ा करो / छोटा करो / पूरा दिखाओ button (`index.html`), `src/app.js` mein pinch + pan wiring, `src/zoom.js` mein scale 1–3x clamp. Hisaab: 360px phone, 32 tile chauda level — 1x par tile 11.25px, 3x par 33.75px. Caveat: pan do-ungli (pinch) gesture se hai; ek ungli drag ab bhi paint karta hai. Asal ungli-tap ki safalta UNTESTED hai. |
| F4 Guide purani ("aa raha hai") | **FIXED — docs** (Task 68, Wave 5) | `docs/CREATOR-GUIDE.md` ab templates/share/remix/HTML export ko maujood feature ki tarah batata hai, jo `index.html` + `src/app.js` mein wired hain. Wave 6 mein guide share/signboard par bhi update hua (neeche F5/F13). |
| F5 Signboard par apna sandesh nahi likh sakte the | **FIXED-in-code — ab feature hai** (Task 76) | बोर्ड rakhte hi `src/app.js` `prompt()` se "बोर्ड पर क्या लिखना है?" poochhta hai aur `setSignboardText` se text board par likh jaata hai; guide bhi yahi kehta hai. Caveat: prompt sirf rakhte waqt aata hai — rakhe hue board ka text baad mein badalne ka UI abhi nahi hai, aur cancel karne par board bina sandesh ke rehta hai. |

**HIGH summary: F1–F5 paanchon FIXED-in-code/docs, koi HIGH khula
nahi bacha — par real-phone aur asal-novice parakh abhi baaki hai
(users 0), isliye ye "publish aasan ho gaya" ka naapa hua daava nahi
hai.**

### Wave 6 ke baaki fix (HIGH se jude / aas-paas ke)

- **Task 74 (F7 ko halka karta hai):** landing par first-visit 3-tap
  kadam — तैयार गेम चुनो → ▶ खेलो → ♻️ रीमिक्स करके अपना बनाओ
  (`#first-visit`, `src/landing.js` `renderFirstVisit`, `src/app.js`
  click wiring: template tak scroll / play mode / remix copy).
- **Task 75 (F13 MEDIUM, ab FIXED-in-code):** `shareFlow`
  (`src/share.js`) pehle native share sheet (`navigator.share`), phir
  clipboard copy, phir haath se copy ka message — har haal mein Hindi
  confirm status mein dikhta hai ("✅ लिंक कॉपी हो गया — दोस्त को
  भेजो!" jaisa). Native sheet asal phone par UNTESTED hai.
- **Task 77 (F14 LOW, ab FIXED-in-code):** undo/redo button khaali
  history par `disabled` rehte hain (`src/save-indicator.js`
  `applyHistoryButtons`), aur autosave indicator "सेव हो गया ✓" jaisa
  saaf text dikhata hai — backend ka naam (indexeddb) ab nahi dikhta.
- **Task 78:** mode button ka label saaf hai — edit mein
  "▶ खेलकर देखो", play mein "✏️ वापस बनाओ" (`playtestLabel`).
- **Task 79:** page khulte waqt Hindi loading skeleton
  ("लोड हो रहा है…", `#loading-skeleton`) dikhta hai, app taiyaar hote
  hi `src/app.js` use chhupa deta hai.

### Baaki MEDIUM/LOW — Wave 6 scope mein nahi the, abhi bhi khule

- **F6** नया गेम / naam badalne ka button abhi nahi (shuruaat demo ya
  template se hi).
- **F7** Template card ke do milte-julte button aur angrezi
  `easy/medium/hard` label abhi bhi hain — 3-tap kadam (Task 74) raasta
  dikhata hai, par card ka confusion poora khatm nahi hua.
- **F8** Toolbar lamba hai, entity palette hamesha khuli hai.
- **F9** Bhasha badalne par aadhi UI Hindi hi rehti hai
  (`applyLang` coverage adhoori).
- **F10** चीज़ hatane ka touch raasta nahi — मिटाओ sirf tile mitata
  hai, entity hatana keyboard (Shift+E) se hi hai.
- **F11** Rule delete/edit ka button nahi.
- **F12** Kuch error abhi bhi raw code mein aate hain (jaise share
  fail par `⚠️ CODE`, QR na bane to `QR: QR_TOO_LARGE`).
- **F15** Board/ledger line pehle screen par hai — jaanboojh kar
  imaandaari ke liye; number ab Ledger 90/100,000 hai.
- **F16** Feedback form ab bhi page mein hai (rules ke baad) — haan,
  ab wo touch buttons ke raaste mein nahi padta kyunki touch controls
  canvas ke paas aa gaye hain; guide use optional kehta hai.
- **F17** Help text ab bhi sabse neeche hai.

Ye khule MEDIUM/LOW agle wave ke ummeedvaar hain; in par koi kaam is
re-check mein nahi kiya gaya. Asal parakh pilot session hi karega
(`docs/PILOT-RUNBOOK.md`) — tab tak saare samay ESTIMATE hi rahenge.

## Wave 7 re-check (Tasks 81–88) — MEDIUM F6/F8/F9/F10/F11/F12 band

Code-reading re-check, real phone abhi bhi UNTESTED, users 0.
Board: **Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 90/100,000 PASS**

| Friction | Status | Saboot |
| --- | --- | --- |
| F6 Naya game/naam nahi | FIXED-in-code (81) | ➕ नया गेम (purana pehle save, phir blank) + ✏️ नाम बदलो wired |
| F8 Palette hamesha khuli | FIXED-in-code (82) | Palette sirf चीज़ रखो tool par, baaki samay hint line |
| F9 Aadhi UI Hindi | FIXED-in-code (83) | 114 bindings, tool/layer/tile/palette/rules/feedback/help bhasha badalte hain; touch hinglish abhi Hindi (touch.js mein hinglish nahi) |
| F10 Entity touch se nahi hate | FIXED-in-code (84) | मिटाओ tap entity pehle hatata hai; aakhri start/goal block, Hindi wajah |
| F11 Rule delete nahi | FIXED-in-code (85) | Har rule par हटाओ (confirm ke saath), replaceRule validated |
| F12 Raw error code | FIXED-in-code (86) | 66 codes Hindi/English/Hinglish line, QR bug bhi fix |
| F5 caveat: board edit-later nahi | FIXED-in-code (87) | Board par tap (चीज़ रखो + बोर्ड) = edit prompt |
| F3 caveat: pan do-ungli | FIXED-in-code (88) | ✋ घुमाओ toggle, ek ungli pan; zoom ke baad kaam ka |

Abhi khule: F7 template do button + angrezi difficulty, F15 board line
(jaanboojh kar), F16 feedback form page mein (optional likha hai),
F17 help text neeche. Asal parakh pilot session hi karega.

## Wave 8 re-check (Tasks 91–94, 99) — F7/F15/F16/F17 + touch hinglish

Code-reading re-check, real phone abhi bhi UNTESTED, users 0.
Board: **Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 100/100,000 PASS**

| Friction | Status | Saboot |
| --- | --- | --- |
| F7 Template do milte-julte button + angrezi difficulty | FIXED-in-code (91) | 📖 तैयार गेम गाइड के साथ शुरू करो vs ♻️ रीमिक्स — अपनी कॉपी बनाओ, बिना गाइड; hint line farq samjhati hai; difficulty आसान/बीच का/मुश्किल · Aasan/Beach ka/Mushkil · Easy/Medium/Hard |
| F15 Board line bina matlab | FIXED-in-code (92), number jaanboojh kar wahi | Board line ke neeche Hindi explainer: ye sachchi report hai, padhna zaroori nahi; Users 0 · Revenue ₹0 · Ledger 100/100,000 dikhta rehta hai |
| F16 Feedback form raaste mein | FIXED-in-code (93) | Collapsed <details>, summary par optional — चाहो तो बाद में; form andar poora kaam karta hai |
| F17 Help sabse neeche | FIXED-in-code (94) | Help collapsed details canvas se pehle; keyboard ? ke liye pehle game tap/click karke select karna likha; aria-describedby id wahi |
| F9 bacha hua: touch hinglish | FIXED-in-code (99) | Baayaan/Daayaan/Koodo visible + aria, exporter se mel |

Ab F1–F17 saare FIXED-in-code/docs hain — par asal novice aur real
phone par parakh abhi baaki hai (users 0, pilot replies awaited).
Ye "publish aasan ho gaya" ka naapa hua daava nahi hai.
