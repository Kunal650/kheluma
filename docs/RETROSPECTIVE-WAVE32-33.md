# Kheluma — Wave 32–33 Retrospective

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ

**Board: Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 227/100,000 PASS
(Waves 32–33: 217 → 227, Tasks 221–230, 10 PASS, 0 naye DEFERRED;
purane 3 DEFERRED ab bhi deferred)**
Updated: 2026-12-29. Pichla retrospective:
`docs/RETROSPECTIVE-WAVE30-31.md` (ledger 217 par band hua tha);
ye retrospective usi 217 se shuru hota hai.

Kheluma ek maker tool hai. Ye kabhi play-and-earn ya real-money
gaming product nahi hai, aur kisi ko income ka vaada nahi kiya
gaya. Pricing unchanged hai aur kuch bhi sale par nahi hai: free
editor, planned packs ₹199–499, planned bundle ₹999, V1 mein koi
subscription nahi. Ye prices plan hain, sales nahi — revenue ₹0
hai.

## Numbers verify kiye gaye (ledger se, andaza nahi)

`docs/LEDGER.md` aur `CHANGELOG.md` ki Wave 32–33 rows se, aur
coordinator ke merge record se:

- Kul task rows: **230** (Tasks 1–230)
- **PASS: 227** · **DEFERRED: 3** (Tasks 104, 106, 107 — teeno
  Wave 9 ke, is period mein koi naya DEFERRED nahi)
- Waves 32–33 mein naye PASS: 5 + 5 = **10**
  (217 + 10 = 227 — board number sahi hai)
- Wave 32 ant par ledger **222** raha; Wave 33 ant par ledger
  **227**, tests ka count **1795**. Shuruaat (Wave 31 ant) par
  ledger 217 aur tests ka count **1680** tha. Wave 32 ke beech
  ke merge ka alag tests/commit record yahan uplabdh nahi hai,
  isliye koi beech ka number invent nahi kiya gaya. Test badhna
  saboot hai ki code par jaanch badhi — ye users, quality-on-phone,
  ya demand ka saboot bilkul nahi hai.

## Per-wave summary — kya bana

| Wave | Focus | Tasks | PASS | Honest note |
| --- | --- | ---: | ---: | --- |
| 32 | Pinch kinare/export haar-jeet copy/phone checklist print/memory leak/retrospective | 221–225 | 5 | Pinch/pan kinare jaanch aur fix (`test/pinch-pan-edge.test.mjs` 13 tests; 3 asal bug fix — neeche bug section; `docs/PINCH-PAN-EDGE-WAVE32.md`; real phone UNTESTED), export haar/jeet Hindi copy jaanch aur fix (`test/export-win-lose-copy.test.mjs` 6 tests, 5 haalat × 3 bhasha displayed HUD pin; haar copy editor ki thi — export mein Edit button nahi, ab kaaran + asal restart naam, band darwaze par Hindi sandesh, jeet par share line; koi prize/cash daava nahi; real phone UNTESTED), pilot phone checklist print page (`pilot-phone-checklist.html` ek-page A4 Hindi, 10 jaanchen tick-box + PASS/FAIL/UNTESTED gola, sach board 0/10, zero external, SW precache; 10 tests; asal print/phone UNTESTED), editor memory leak jaanch aur fix (`test/editor-memory-leak.test.mjs` 10 tests naapkar; 2 asal bug fix — entities MAX_ENTITIES=2000 cap placeEntity mein, rules MAX_RULES=100 cap + Hindi status; undo/listener/timer/RAF/object-URL bounded prove; `docs/EDITOR-MEMORY-LEAK-AUDIT.md`; real phone heap UNTESTED), Wave 30–31 retrospective (gate 0/10 sach, deferred 104/106/107 barkarar, Captain650 sign-off pending sach, UNTESTED list; 12 tests). Ledger 217 → 222. |
| 33 | Entities cap copy/export darwaza/checklist print docs/rules cap/docs sweep | 226–230 | 5 | Entities cap Hindi copy jaanch aur fix (`test/entities-cap-copy.test.mjs` 10 tests; 2 bug fix — keyboard par cap wajah announcement se overwrite hokar jhootha "रखा" screen-reader ko jaata tha, ab cap wajah aakhri status; copy mein 2000 number teeno bhasha, MAX_ENTITIES se pin; kinare 1999/2000/2001 naapkar; `docs/ENTITIES-CAP-COPY-WAVE33.md`; real phone/SR UNTESTED), export band darwaza gehri jaanch aur fix (`test/export-door-more.test.mjs` 20 tests; 2 bug fix — HUD aria-live har frame likha jaata tha, 601 writes se 2, ab sirf badlaav par; switch/rule darwaze par galat "चाबी लो" salah, ab asal raaste ka sandesh teeno bhasha; chaabi/dusra darwaza/restart sim se verify; `docs/EXPORT-DOOR-WAVE33.md`; real phone UNTESTED), pilot checklist print test docs aur page fix (`docs/PILOT-CHECKLIST-PRINT-TEST-HINDI.md` A4/A5/B&W/Hindi font/tick-box PASS-FAIL mapdand, asal print UNTESTED sach; page print bug fix — tick-box 16pt, overflow/clip guard, B&W rang; guard test 15 tests), editor rules cap jaanch aur fix (`test/editor-rules-cap.test.mjs` 14 tests; 3 bug fix — delete+re-add duplicate rule id se game invalid, nextRuleId se theek; import pehle kaat-ta tha phir kharab hataata tha, ab kharab/duplicate pehle chhoote; rule chhootna chup-chaap tha, ab tri-bhasha notice; `docs/EDITOR-RULES-CAP-WAVE33.md`; real phone UNTESTED), docs stale sweep aur guard sakht (~14 stale current daave 10 files mein fix — shell/export/boot size, share 1,482, README 6 templates, WIN-SHARE wired sach; guard 8 tests — nonzero users/revenue daava mana, size pins disk-naap se bandhe; historical docs nahi chhue; shell headroom pin bachane comment condense, cap nahi badhaya, size dobara naap initial 611.6 KiB, total 866.7 KiB, headroom 53.3 KiB). Ledger 222 → 227. |

Dono waves ka pattern ek hi hai: **kinaron ki gehri jaanch,
cap/copy ki sachchai, aur pilot taiyaari** — Wave 30–31 mein
pinch center aur pan ke bug mile the, Wave 32 mein usi pinch ke
aur kinare par 3 aur bug mile; Wave 32 mein entities/rules par
cap lage, Wave 33 mein unhi caps ki copy aur rules cap ke kinare
par aur bug mile; export ki haar/jeet aur band darwaze ki copy
asal haalat se milayi gayi; phone checklist print page aur uske
print-test mapdand bane. Koi naya genre, nayi mechanic, account,
hosting ya subscription nahi ghusa.

## Bug kahani — kinare par bug milte rahe, cap ke peeche copy bhi

Sach pehle: **in dono waves ki sabse badi jeet naye feature
nahi, kinaron par mile bug aur jhoothi copy ka band hona hai.**

- **Wave 32, pinch kinare (Task 221): 3 asal bug mile aur fix
  hue.** (1) Mili hui ungliyon par ratio 0 snap-back karta tha
  aur overflow Infinity min par gir jaata tha. (2) Rect/
  orientation badalne par pinch/pan jump karta tha — pointers
  ab canvas-internal px mein hain. (3) Pan toggle beech-drag
  mein paint jaari reh jaata tha. Ye Wave 30 ke pinch center
  drift aur Wave 31 ke 4 pinch/pan bug ke baad ki teesri parat
  hai: har gehri jaanch mein kinare par naya bug mila hai, isliye
  "pinch fix ho gaya" kabhi "pinch mein bug nahi" nahi mana
  gaya. Real phone par asal ungliyon se ab bhi UNTESTED hai.
- **Wave 32, export haar/jeet copy (Task 222): haar copy jhooth
  bol rahi thi.** Export mein haar par editor wali copy dikhti
  thi, jabki export mein Edit button hai hi nahi — khiladi ko
  woh raasta bataya ja raha tha jo wahan hai hi nahi. Ab haar
  par kaaran aur asal restart naam, band darwaze par Hindi
  sandesh, aur jeet par share line hai, teeno bhasha mein
  displayed HUD pin ke saath. Koi prize/cash daava nahi joda
  gaya. Asal phone par export kholkar haar/jeet dekhna ab bhi
  UNTESTED hai.
- **Wave 32, memory leak (Task 224): 2 asal bug, dono cap
  gayab the.** Naapkar jaanch mein mila ki entities par cap
  placeEntity mein tha hi nahi (ab MAX_ENTITIES=2000) aur rules
  par cap nahi tha (ab MAX_RULES=100, Hindi status ke saath).
  Undo/listener/timer/RAF/object-URL bounded prove hue — ye
  Node naap hai; real phone heap ab bhi UNTESTED hai.
- **Wave 33, entities cap copy (Task 226): screen-reader ko
  jhooth jaata tha.** Keyboard par cap ki wajah announcement se
  overwrite ho jaati thi aur screen-reader ko jhootha "रखा"
  sunai deta tha — cheez rakhi gayi hi nahi thi. Ab cap wajah
  aakhri status hai, aur copy mein 2000 ki seema teeno bhasha
  mein MAX_ENTITIES se pin hai. Kinare 1999/2000/2001 naapkar
  verify hue; asal screen reader aur real phone ab bhi
  UNTESTED hain.
- **Wave 33, export band darwaza (Task 227): 2 bug, ek shor,
  ek galat salah.** HUD aria-live har frame likha jaata tha —
  601 writes se ghata kar 2, ab sirf badlaav par likha jaata
  hai, warna screen-reader par shor hi shor hota. Switch/rule
  darwaze par galat "चाबी लो" salah milti thi jabki raasta
  chaabi ka tha hi nahi; ab asal raaste ka sandesh teeno bhasha
  mein hai. Chaabi, dusra darwaza aur restart sim se verify
  hue; real phone UNTESTED hai.
- **Wave 33, rules cap (Task 229): 3 asal bug mile aur fix
  hue.** (1) Delete+re-add par duplicate rule id se game
  invalid ho jaata tha — nextRuleId se theek hua. (2) Import
  pehle kaat-ta tha phir kharab hataata tha, isliye sahi rules
  bhi kat sakte the — ab kharab/duplicate pehle chhoote hain.
  (3) Rule chhootna chup-chaap tha — ab tri-bhasha notice
  milta hai. Wave 32 mein laga MAX_RULES=100 cap sahi tha, par
  uske kinare Wave 33 mein hi saaf hue. Real phone UNTESTED hai.
- **Wave 33, docs sweep (Task 230): stale daave chauthi baar
  mile, guard aur sakht hua.** ~14 stale current daave 10
  files mein the (shell/export/boot size, share 1,482, README
  6 templates, WIN-SHARE wired sach). Guard mein nonzero
  users/revenue daava mana hua aur size pins disk-naap se
  bandhe — src badle to docs dobara naapna padega. Shell
  headroom pin bachane comment condense hua, cap nahi badhaya
  gaya; dobara naap par initial 611.6 KiB, total 866.7 KiB,
  headroom 53.3 KiB raha. Sach ye bhi hai ki headroom Wave 31
  ant ke 61.2 KiB se ghat kar 53.3 KiB hai — kaam badha hai,
  jagah ghatee hai, pin (50 KiB) ke upar ab bhi hai par patla
  hota ja raha hai; ye khula flag hai, band nahi.

## Kya deferred raha — aur kya sirf "nahi hua"

**Naye DEFERRED: 0.** Waves 32–33 ke 10 tasks sab PASS hue.
Lekin PASS ka matlab "sab ho gaya" nahi hai; neeche ki cheezein
jaan-boojh kar nahi hui aur ledger/docs mein waisa hi likha hai:

| Cheez | Haalat | Wajah |
| --- | --- | --- |
| Tasks 104 (multi-level), 106 (power-up/double jump), 107 (coin magnet/heart) | Ab bhi **DEFERRED**, count nahi hue | Wave 9 co-boss gate: scope expansion/new mechanic pilot proof se pehle nahi. Is period mein in par kaam nahi hua — ye gate compliance hai, bhool nahi. |
| Demo video upload | **Nahi hua** | Upload pack ab bhi DRAFT hai, Kunal pass gate ke peeche; video kahin upload nahi, koi public link nahi, koi fake link nahi. |
| Naya outreach / follow-up bhejna | Nahi bheja gaya | Pilot replies awaited hain; follow-up timing plan ke hisaab se hi hoga, bina fresh agreement ke koi naya touch nahi, Reddit route band hai. |
| Pilot session / phone jaanch / print / scan / download | Nahi hua | Phone checklist print page (223) aur print-test mapdand (228) taiyaar hain; asal session, asal phone jaanch, asal print, asal QR scan aur asal phone download — kuch nahi hua. |
| Board snapshot cron lagana | Nahi lagaya gaya | Pichhli waves ki taiyaari waisi ki waisi hai; two-key gate ke bina cron nahi lagega. |
| Paid pack / public lock / sale | Gate ke peeche | Pilot gate 0/10 hai (neeche); pricing plan hai, sale nahi, koi payment path nahi khula. |
| Shell headroom | **Khula flag, patla hota hua** | Headroom 61.2 KiB (Wave 31 ant) se ghat kar 53.3 KiB (Task 230 naap) — pin 50 KiB ke upar hai, cap nahi badhaya gaya, par har wave kaam badhne se jagah ghat rahi hai. Agli waves mein shrink ya condense lagega; gate/cap badha kar aaram nahi liya jaayega. |
| Final trademark/domain/handle checks | Baaki | "Kheluma" abhi bhi working name hai — legal clearance nahi hua. |

## Captain650 gate compliance

Captain650 co-boss hai; two-key PASS public merges, pricing aur
claims par lagta hai. Is period mein compliance kaam ke scope aur
docs ke shabdon se dikhta hai:

1. **Pilot-serving-only scope gate chala.** Waves 32–33 ke
   saare 10 tasks pilot gate ko serve karte hain (pinch kinare,
   export haar/jeet copy, phone checklist print page, memory
   leak, retrospective, entities cap copy, export darwaza,
   checklist print docs, rules cap, docs sweep). Scope
   expansion ek bhi nahi: 104/106/107 deferred hi rahe, naya
   genre/account/hosting/subscription nahi aaya.
2. **Claims sach rahe.** Retrospective mein gate 0/10 sach,
   phone checklist print page par sach board 0/10, docs sweep
   ne stale daave current kiye aur nonzero users/revenue daava
   guard se mana kiya; koi fake rating, fake user ya earning
   vaada nahi. Descriptor wahi hai: "Kheluma: make 2D games in
   your browser"; play-and-earn positioning kahin nahi.
3. **Pricing unchanged.** ₹199–499 packs / ₹999 bundle plan hi
   hain, kuch sale par nahi gaya, koi payment path nahi khula.
4. **"Taiyaar" ko "ho gaya" nahi likha.** Print page ke saath
   "asal print/phone UNTESTED", cap copy ke saath "real
   phone/SR UNTESTED", memory leak ke saath "real phone heap
   UNTESTED" — har jagah saaf likha hai. Jhoothi copy (haar
   copy, jhootha "रखा", galat "चाबी लो") fix hui, chhupayi
   nahi gayi.
5. **Gate/cap chupke se nahi badha.** Shell cap wahi raha;
   headroom comment condense se bachaya gaya aur ghatna
   (61.2 → 53.3 KiB) khule flag ke roop mein likha gaya, aaram
   ke liye hadd nahi badhi.

Ek sach ye bhi hai: ledger mein Waves 32–33 ke liye Captain650
ka alag sign-off record nahi hai — sign-off pending/awaited
hai, aur compliance upar ke scope/claims saboot se padha gaya
hai, koi sign-off invent nahi kiya gaya. 100,000 ek ledger hai
specialist agent-tasks ka, waves mein, har ek spec +
deliverable + test evidence + boss/co-boss review ke saath — ek
saath chalte 100,000 agents nahi, aur users/downloads/revenue
ka number bilkul nahi.

## Gate status — sach, sab zero

Gate status: **NOT STARTED — 0 creators ne hissa liya hai. Gate
pass bhi nahi hua, fail bhi nahi; pilot data hai hi nahi.**
Waves 32–33 ki taiyaari ne gate ko ek bhi point aage nahi
badhaya, aur ye retrospective aisa daava bhi nahi karta.

| # | Criterion | Target | Actual |
| --- | --- | --- | ---: |
| 1 | Creators jo maker try karein | 10 creators | **0 / 10** |
| 2 | Bina madad 30 minute se kam mein playable game publish | ≥ 7 of 10 | **0 / 10** |
| 3 | Game link share ya kisi aur ka game remix | ≥ 3 of 10 | **0 / 10** |
| 4 | Dusre din second session ke liye wapas | ≥ 2 of 10 | **0 / 10** |
| 5 | Approved payment path se paid commitment | ≥ 1 | **0 / 10** |

- **Users 0. Revenue ₹0. Cost ₹0.** Pinch fix, copy fix, cap
  fix, print page, docs sweep — inmein se kuch bhi kisi
  criterion mein count nahi hota. Outreach, post ki permission,
  live post, like, waitlist, ya "haan, try karunga" bhi nahi.
- **Pilot replies abhi awaited hain** — ek bhi pilot session
  nahi hua, is period mein koi naya outreach nahi bheja gaya.
- Dashboard aur scorecard kabhi disagree karein to scorecard
  rows source of truth hain.

## Honest limits — Waves 32–33 ke baad bhi jo UNTESTED hai

- **Real phone abhi bhi UNTESTED hai.** Ye sabse bada unknown
  hai aur Waves 32–33 mein bhi nahi hata. Pinch kinare, export
  copy, cap copy, rules cap aur memory leak — sab
  Node/simulation evidence hain; phone par FPS, validate samay,
  paint feel, asal ungliyon ka pinch/pan bartav, asal heap —
  kuch measured nahi.
- **Asal screen reader UNTESTED hai.** Cap wajah ka aakhri
  status aur aria-live writes 601 se 2 hona code/test level par
  hai; asal screen reader ke saath editor aur export chalana
  abhi baaki hai.
- **Asal speaker UNTESTED hai.** Sound ka phone-speaker sim
  pichhli waves ka hai; asal phone speaker par sunna abhi bhi
  nahi hua.
- **Asal QR scan UNTESTED hai.** Print-qr host allowlist se
  surakshit hai, lekin asal phone camera se screen/chhape
  poster par, tirchhe angle, kam roshni aur ~50 cm doori par
  scan — sab UNTESTED.
- **Asal print UNTESTED hai.** Phone checklist print page
  (223), print-test mapdand (228), print-qr page, score sheet,
  din checklist, pilot invite aur poster — sab print-ready
  hain, lekin asal printer par A4/A5, B&W, Hindi font, margin,
  tick-box aur ek-page fit — kuch chhapa nahi gaya.
- **Asal download/file-picker UNTESTED hai.** Export file aur
  pilot backup ka download/restore test mein prove hai; asal
  phone browser mein download, file-picker se file chunna,
  export kholkar khelna aur restore ka bartav UNTESTED hai.
  Asal clipboard bhi UNTESTED hai — tracker se score-sheet CSV
  copy asal phone browser mein kabhi nahi hui.
- In waves ke naye UNTESTED hisse: pinch kinare asal ungliyon
  se; export haar/jeet aur band darwaze ki nayi copy asal
  creator ke saamne; phone checklist print page ka asal print
  aur tick-box par asal nishaan; entities cap ki wajah asal
  screen reader par; rules cap notice asal phone par; docs
  sweep ke current size daave asal phone ki gati ka saboot
  nahi hain.
- Puraane UNTESTED bhi wahi hain: FPS/frame budget real phone
  par, airplane-mode PWA reload, real-browser IndexedDB,
  install prompt, 320px layout hardware par, pinch/pan asal
  ungliyon se, sticky play layout, native share sheet,
  themes/music asal device par (audio autoplay samet), do-tab
  warning asal browser mein, offline install asal phone par,
  draft recovery asal browser crash ke baad, boot guard ka asal
  browser mein bartav. Saara device evidence abhi bhi Node
  tests, fake-DOM, fake-IndexedDB, fake-AudioContext aur
  software rasterizer hai.
- **Koi asal user nahi hai.** Users 0. Bot win, play sim,
  tutorial minutes aur validator PASS scripted/estimate hain,
  insaan ka saboot nahi. "Mazedaar hai" jaisa koi daava kahin
  nahi kiya gaya, kyunki kisi ne abhi khela hi nahi.
- **Kuch kamaaya nahi hai.** Revenue ₹0, cost ₹0. Planned pack
  prices (₹199–499, bundle ₹999) pilot gate ke peeche khade
  untested plan hain.

## Agla kadam — pilot proof, aur kuch nahi

Agla kadam naya feature nahi hai. Agla kadam **pilot proof**
hai, aur har kadam pilot ko serve kare:

1. **Pilot replies ka intezaar**; follow-up timing plan ke
   hisaab se hi — bina fresh agreement ke koi naya touch nahi,
   Reddit route band rahega.
2. Pehla session agree hote hi runbook, din checklist
   (`pilot-day-checklist.html`), phone checklist
   (`docs/PILOT-DAY-PHONE-CHECKLIST-HINDI.md`) aur uske print
   page (`pilot-phone-checklist.html`) se chalao, consent
   template, tutor FAQ aur time tracker ke saath, aur
   **real-phone check pehle session ke andar** — creator ke
   apne phone par FPS, validate samay, airplane reload,
   IndexedDB, QR scan, install, sticky layout, native share,
   clipboard, download/restore, export kholkar khelna, pinch
   asal ungliyon se, sound, screen reader jahan mumkin ho. Ye
   check pilot ka hissa hai, formality nahi.
3. Session se pehle invite/poster/score-sheet/checklist ka ek
   asal print aur usi chhape page ka phone scan karke
   print/scan UNTESTED hatao — kagaz par jo toote, wahi pehle
   fix hoga. Print-test mapdand
   (`docs/PILOT-CHECKLIST-PRINT-TEST-HINDI.md`) usi jaanch ke
   liye hai.
4. Audit ka silsila jaari rakho: pinch mein teen parat tak bug
   mile aur cap ke kinare agli wave mein saaf hue — "ek baar
   fix ho gaya" ko kabhi "ab bug nahi" mat maano. Shell
   headroom flag (53.3 KiB, pin 50 KiB) bhi isi list mein
   rahega; gate/cap badhane ke bajaye shrink/condense hoga.
5. Demo video upload sirf Kunal pass gate ke baad; upload pack
   DRAFT hi rahega jab tak wo pass na de.
6. Jo asal mein ho wahi scorecard mein likho — zeros aur
   toot-phoot samet. Deferred 104/106/107, naye
   genre/account/hosting/subscription, paid pack, itch page
   publish, jam entry aur public lock — sab gate ke baad ya
   alag two-key faisle se. Gate fail ho to pehle product/guide
   fix hoga, extra creators jod kar result dilute nahi hoga.

Board, unchanged: **Users 0 · Revenue ₹0 · Cost ₹0 · Ledger
227/100,000 PASS (Waves 1–33, 3 DEFERRED not counted).**
