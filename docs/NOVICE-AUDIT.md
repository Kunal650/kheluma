# Kheluma Novice Walkthrough Audit — pehli baar se publish tak

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ

Board: **Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 70/100,000 PASS**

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
  ₹0 · Ledger 70/100,000") — imaandaari ke liye sahi, par pehli baar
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
