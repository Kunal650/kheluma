# Kheluma — Wave 34–35 Retrospective

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ

**Board: Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 237/100,000 PASS
(Waves 34–35: 227 → 237, Tasks 231–240, 10 PASS, 0 naye DEFERRED;
purane 3 DEFERRED ab bhi deferred)**
Updated: 2026-12-29. Pichla retrospective:
`docs/RETROSPECTIVE-WAVE32-33.md` (ledger 227 par band hua tha);
ye retrospective usi 227 se shuru hota hai.

Kheluma ek maker tool hai. Ye kabhi play-and-earn ya real-money
gaming product nahi hai, aur kisi ko income ka vaada nahi kiya
gaya. Pricing unchanged hai aur kuch bhi sale par nahi hai: free
editor, planned packs ₹199–499, planned bundle ₹999, V1 mein koi
subscription nahi. Ye prices plan hain, sales nahi — revenue ₹0
hai.

## Numbers verify kiye gaye (ledger se, andaza nahi)

`docs/LEDGER.md` aur `CHANGELOG.md` ki Wave 34–35 rows se, aur
coordinator ke merge record se:

- Kul task rows: **240** (Tasks 1–240)
- **PASS: 237** · **DEFERRED: 3** (Tasks 104, 106, 107 — teeno
  Wave 9 ke, is period mein koi naya DEFERRED nahi)
- Waves 34–35 mein naye PASS: 5 + 5 = **10**
  (227 + 10 = 237 — board number sahi hai)
- Wave 34 ant par ledger **232**, tests ka count **1862**
  (commit ee1da12); Wave 35 ant par ledger **237**, tests ka
  count **1972** (commit 1556ea5). Shuruaat (Wave 33 ant) par
  ledger 227 aur tests ka count **1795** tha. Test badhna
  saboot hai ki code par jaanch badhi — ye users, quality-on-phone,
  ya demand ka saboot bilkul nahi hai.
- Shell size: Wave 34 ant par initial 614.1 KiB, total 869.2 KiB
  (cap unchanged); Wave 35 ant par comment condense ke baad
  initial 611.0 KiB, total 866.7 KiB, headroom 53.3 KiB, cap
  nahi badhaya gaya.

## Per-wave summary — kya bana

| Wave | Focus | Tasks | PASS | Honest note |
| --- | --- | ---: | ---: | --- |
| 34 | Rules import kinare/HUD aria-live editor/checklist B&W print/entities cap playtest/retrospective | 231–235 | 5 | Rules import kinare jaanch aur fix (`test/rules-import-edges.test.mjs` 13 tests; 3 asal bug fix — non-object rule aur galat-type rules chup-chaap chhootte the notice nahi aata tha, warnings-cap ki baadh mein rule-loss warning record hi nahi hota tha, ab pehla rule-loss warning cap ke baad bhi bachta hai; `docs/RULES-IMPORT-EDGES.md`; real phone UNTESTED), editor HUD aria-live jaanch aur fix (`test/hud-aria-live-editor.test.mjs` 11 tests; editor play/edit HUD har frame likhta tha ~60 writes/s, keyboard double announcement, validate duplicate — ek hi setLiveText raasta, sirf badlaav par write; `docs/HUD-ARIA-LIVE-EDITOR.md`; real screen-reader UNTESTED), checklist B&W print sim aur fix (`test/checklist-bw-print-sim.test.mjs` 20 tests; day checklist/score sheet print CSS fix — border contrast ≥4.5:1, tick-box 16pt, clip/overflow guard, header repeat, Nirmala UI fallback; `docs/CHECKLIST-BW-PRINT-SIM-HINDI.md`; asal print UNTESTED), entities cap playtest sim aur fix (`test/entities-cap-playtest.test.mjs` 11 tests; 999 enemy + 999 door par sim tick 81–183 ms tha — door tile-cell index se 300 ticks 24.3–54.9 s se 1.3–5.2 s, simHash identical; cap fixture validate/share/export naap; `docs/ENTITIES-CAP-PLAYTEST.md`; real phone UNTESTED), Wave 32–33 retrospective (gate 0/10 sach, deferred 104/106/107 barkarar, Captain650 sign-off pending sach, UNTESTED list; 12 tests). Ledger 227 → 232. |
| 35 | Door index/HUD live text/print contrast/rules warning copy/docs stale sweep | 236–240 | 5 | Door index gehri jaanch aur fix (`test/door-index-more.test.mjs` 26 tests; 3 asal bug fix — stacked 999 darwaze cell scan ~550ms/tick se representative index par ~1.3–2.7ms/tick, simHash identical; rule closeDoor doorway pending-hold bypass; mid-sim door add/remove index ko nahi dikhta tha; `docs/DOOR-INDEX-WAVE35.md`; real phone UNTESTED), HUD live text jaanch aur fix (`test/hud-live-text-more.test.mjs` 18 tests; 7 asal bug fix — draft banner duplicate announcement, validate stale status, space-only jeet/haar text chup, tutorial bhasha atka, wahi-bhasha re-render, export card guard gayab, setLiveText undefined; `docs/HUD-LIVE-TEXT-WAVE35.md`; real screen-reader UNTESTED), print contrast guard sab pages aur fix (`test/print-contrast-guard.test.mjs` 48 tests; sab 13 pages ke print-effective rang naape — safed-on-rang gayab risk, print CSS gayab 3 jagah, halki lakeerein, rang-par-nirbhar jaankari, fix sirf print CSS mein; `docs/PRINT-CONTRAST-GUARD-WAVE35.md`; asal print UNTESTED), rules warning Hindi copy aur fix (`test/rules-warning-copy.test.mjs` 12 tests; 4 copy dikkat fix — jhootha "baaki game theek hai" hata, chhoote ki sankhya+kaaran+action teeno bhasha, cap copy mein 100 seema number, sankhya invent nahi; `docs/RULES-WARNING-COPY-WAVE35.md`; real phone UNTESTED), docs stale sweep aur guard (CREATOR-GUIDE sabse bada stale 3→6 templates aur naye button sach, ITCH draft + video script wahi daava fix, size daave disk-naap; `test/docs-stale-sweep-wave35.test.mjs` 6 tests; `docs/DOCS-STALE-SWEEP-WAVE35.md`; shell comment condense headroom 53.3 KiB cap nahi badhaya, initial 611.0 KiB total 866.7 KiB). Ledger 232 → 237. |

Dono waves ka pattern ek hi hai: **pichhli wave ke fix ke kinaron
ki gehri jaanch, aur copy/print ki sachchai** — Wave 33 mein
rules cap aur uski notice bani thi, Wave 34 mein rules import ke
kinare par rule chup-chaap chhootna mila aur Wave 35 mein usi
warning ki copy ka jhootha daava hata; Wave 33 mein export HUD
aria-live spam band hua tha, Wave 34 mein editor HUD mein wahi
bimari mili aur Wave 35 mein live text ke 7 aur kinare mile;
Wave 34 mein door index se sim ~10x fast hua, Wave 35 mein usi
index ke stacked-darwaze kinare par 3 bug mile; print jaanch
checklist se badh kar sab 13 pages tak gayi. Koi naya genre,
nayi mechanic, account, hosting ya subscription nahi ghusa.

## Bug kahani — fix ke peeche kinare, copy ke peeche jhooth

Sach pehle: **in dono waves ki sabse badi jeet naye feature
nahi, pichhle fix ke kinaron par mile bug aur jhoothi copy ka
band hona hai.**

- **Wave 34, rules import kinare (Task 231): 3 asal bug mile
  aur fix hue.** Non-object rule aur galat-type rules
  chup-chaap chhoot jaate the, notice aata hi nahi tha; aur
  warnings-cap ki baadh mein rule-loss warning record hi nahi
  hota tha — matlab sabse zaroori chetaavni hi gum ho jaati
  thi. Ab pehla rule-loss warning cap ke baad bhi bachta hai.
  Wave 33 mein rules cap ki tri-bhasha notice bani thi; ye
  usi ke import kinare hain. Real phone UNTESTED hai.
- **Wave 34, editor HUD aria-live (Task 232): wahi bimari,
  dusri jagah.** Wave 33 mein export HUD har frame aria-live
  likhta tha (601 writes se 2); Wave 34 mein mila ki editor
  play/edit HUD bhi har frame likhta tha, ~60 writes/s, saath
  mein keyboard double announcement aur validate duplicate.
  Ab ek hi setLiveText raasta hai, sirf badlaav par write.
  Asal screen reader UNTESTED hai.
- **Wave 34, checklist B&W print sim (Task 233): sim mein
  print tootta tha.** Day checklist aur score sheet ke print
  CSS mein border contrast, tick-box size, clip/overflow aur
  header repeat ki dikkat mili; fix ke baad border contrast
  ≥4.5:1, tick-box 16pt, Nirmala UI fallback hai. Ye sim hai —
  asal print ab bhi UNTESTED hai, kagaz par kuch chhapa nahi.
- **Wave 34, entities cap playtest (Task 234): cap sahi tha,
  sim dheema tha.** 999 enemy + 999 door par sim tick 81–183 ms
  tha; door tile-cell index se 300 ticks 24.3–54.9 s se
  1.3–5.2 s hue aur simHash identical raha — vyavhaar nahi
  badla, sirf gati badhi. Cap fixture validate/share/export
  par naapa gaya. Real phone par ye gati UNTESTED hai.
- **Wave 35, door index kinare (Task 236): 3 asal bug mile
  aur fix hue.** (1) Stacked 999 darwaze cell scan ~550ms/tick
  lete the — representative index se ~1.3–2.7ms/tick, simHash
  identical. (2) Rule closeDoor doorway pending-hold ko bypass
  karta tha. (3) Mid-sim door add/remove index ko dikhta hi
  nahi tha. Wave 34 ka door index sahi disha tha, par uske
  kinare Wave 35 mein hi saaf hue. Real phone UNTESTED hai.
- **Wave 35, HUD live text (Task 237): 7 asal bug mile aur
  fix hue.** Draft banner duplicate announcement, validate
  stale status, space-only jeet/haar text chup rehna, tutorial
  bhasha atka, wahi-bhasha re-render, export card guard gayab,
  setLiveText undefined. Ye teesri parat hai live-text jaanch
  ki (Wave 33 export, Wave 34 editor, Wave 35 live text) —
  har parat mein naya kinara mila, isliye "live text fix ho
  gaya" kabhi "live text mein bug nahi" nahi mana gaya. Asal
  screen reader UNTESTED hai.
- **Wave 35, print contrast guard (Task 238): sab 13 pages
  naape gaye.** Safed-on-rang print mein gayab hone ka risk,
  3 jagah print CSS gayab, halki lakeerein aur rang-par-nirbhar
  jaankari mili; fix sirf print CSS mein hua. Guard 48 tests
  ka hai, par ye naap hai, chhapa kagaz nahi — asal print
  UNTESTED hai.
- **Wave 35, rules warning copy (Task 239): jhootha daava
  hata.** Warning copy "baaki game theek hai" kehti thi jabki
  ye jaancha hi nahi gaya tha. Ab chhoote ki sankhya, kaaran
  aur action teeno bhasha mein hai, cap copy mein 100 seema
  number hai, aur sankhya invent nahi ki jaati. Real phone
  UNTESTED hai.
- **Wave 35, docs stale sweep (Task 240): stale daave phir
  mile.** CREATOR-GUIDE sabse bada stale tha — 3 templates ka
  daava jabki 6 hain, naye button ka zikr gayab; ITCH draft aur
  video script mein wahi daava fix hua, size daave disk-naap
  se bandhe. Shell headroom pin bachane comment condense hua,
  cap nahi badhaya gaya; dobara naap par initial 611.0 KiB,
  total 866.7 KiB, headroom 53.3 KiB raha. Sach ye bhi hai ki
  headroom Wave 33 ant ke 53.3 KiB par hi atka hai aur beech
  mein Wave 34 ant par total 869.2 KiB tak badha tha — kaam
  badh raha hai, jagah wahi hai; ye khula flag hai, band nahi.

## Kya deferred raha — aur kya sirf "nahi hua"

**Naye DEFERRED: 0.** Waves 34–35 ke 10 tasks sab PASS hue.
Lekin PASS ka matlab "sab ho gaya" nahi hai; neeche ki cheezein
jaan-boojh kar nahi hui aur ledger/docs mein waisa hi likha hai:

| Cheez | Haalat | Wajah |
| --- | --- | --- |
| Tasks 104 (multi-level), 106 (power-up/double jump), 107 (coin magnet/heart) | Ab bhi **DEFERRED**, count nahi hue | Wave 9 co-boss gate: scope expansion/new mechanic pilot proof se pehle nahi. Is period mein in par kaam nahi hua — ye gate compliance hai, bhool nahi. |
| Demo video upload | **Nahi hua** | Upload pack ab bhi DRAFT hai, Kunal pass gate ke peeche; video kahin upload nahi, koi public link nahi, koi fake link nahi. |
| Naya outreach / follow-up bhejna | Nahi bheja gaya | Pilot replies awaited hain; follow-up timing plan ke hisaab se hi hoga, bina fresh agreement ke koi naya touch nahi, Reddit route band hai. |
| Pilot session / phone jaanch / print / scan / download | Nahi hua | Print sim aur contrast guard taiyaar hain; asal session, asal phone jaanch, asal print, asal QR scan aur asal phone download — kuch nahi hua. |
| Board snapshot cron lagana | Nahi lagaya gaya | Pichhli waves ki taiyaari waisi ki waisi hai; two-key gate ke bina cron nahi lagega. |
| Paid pack / public lock / sale | Gate ke peeche | Pilot gate 0/10 hai (neeche); pricing plan hai, sale nahi, koi payment path nahi khula. |
| Shell headroom | **Khula flag, wahi atka hua** | Headroom 53.3 KiB (Wave 35 ant naap) — Wave 33 ant jitna hi, beech mein total 869.2 KiB tak badha tha; pin ke upar hai, cap nahi badhaya gaya, par har wave kaam badhne se jagah par dabav hai. Agli waves mein shrink ya condense lagega; gate/cap badha kar aaram nahi liya jaayega. |
| Final trademark/domain/handle checks | Baaki | "Kheluma" abhi bhi working name hai — legal clearance nahi hua. |

## Captain650 gate compliance

Captain650 co-boss hai; two-key PASS public merges, pricing aur
claims par lagta hai. Is period mein compliance kaam ke scope aur
docs ke shabdon se dikhta hai:

1. **Pilot-serving-only scope gate chala.** Waves 34–35 ke
   saare 10 tasks pilot gate ko serve karte hain (rules import
   kinare, HUD aria-live editor, checklist B&W print sim,
   entities cap playtest, retrospective, door index, HUD live
   text, print contrast guard, rules warning copy, docs stale
   sweep). Scope expansion ek bhi nahi: 104/106/107 deferred hi
   rahe, naya genre/account/hosting/subscription nahi aaya.
2. **Claims sach rahe.** Retrospective mein gate 0/10 sach,
   docs sweep ne CREATOR-GUIDE ka 3→6 templates daava current
   kiya aur size daave disk-naap se bandhe, rules warning copy
   ka jhootha "baaki game theek hai" hata; koi fake rating,
   fake user ya earning vaada nahi. Descriptor wahi hai:
   "Kheluma: make 2D games in your browser"; play-and-earn
   positioning kahin nahi.
3. **Pricing unchanged.** ₹199–499 packs / ₹999 bundle plan hi
   hain, kuch sale par nahi gaya, koi payment path nahi khula.
4. **"Taiyaar" ko "ho gaya" nahi likha.** Print sim ke saath
   "asal print UNTESTED", HUD fix ke saath "real screen-reader
   UNTESTED", door index gati ke saath "real phone UNTESTED" —
   har jagah saaf likha hai. Jhoothi copy (rules warning ka
   daava, CREATOR-GUIDE ka purana templates daava) fix hui,
   chhupayi nahi gayi.
5. **Gate/cap chupke se nahi badha.** Shell cap wahi raha;
   headroom comment condense se bachaya gaya aur total ka
   869.2 KiB tak badhna khule flag ke roop mein likha gaya,
   aaram ke liye hadd nahi badhi.

Ek sach ye bhi hai: ledger mein Waves 34–35 ke liye Captain650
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
Waves 34–35 ki taiyaari ne gate ko ek bhi point aage nahi
badhaya, aur ye retrospective aisa daava bhi nahi karta.

| # | Criterion | Target | Actual |
| --- | --- | --- | ---: |
| 1 | Creators jo maker try karein | 10 creators | **0 / 10** |
| 2 | Bina madad 30 minute se kam mein playable game publish | ≥ 7 of 10 | **0 / 10** |
| 3 | Game link share ya kisi aur ka game remix | ≥ 3 of 10 | **0 / 10** |
| 4 | Dusre din second session ke liye wapas | ≥ 2 of 10 | **0 / 10** |
| 5 | Approved payment path se paid commitment | ≥ 1 | **0 / 10** |

- **Users 0. Revenue ₹0. Cost ₹0.** Rules fix, HUD fix, door
  index, print guard, docs sweep — inmein se kuch bhi kisi
  criterion mein count nahi hota. Outreach, post ki permission,
  live post, like, waitlist, ya "haan, try karunga" bhi nahi.
- **Pilot replies abhi awaited hain** — ek bhi pilot session
  nahi hua, is period mein koi naya outreach nahi bheja gaya.
- Dashboard aur scorecard kabhi disagree karein to scorecard
  rows source of truth hain.

## Honest limits — Waves 34–35 ke baad bhi jo UNTESTED hai

- **Real phone abhi bhi UNTESTED hai.** Ye sabse bada unknown
  hai aur Waves 34–35 mein bhi nahi hata. Rules import, door
  index gati, entities cap playtest aur warning copy — sab
  Node/simulation evidence hain; phone par FPS, validate samay,
  paint feel, asal ungliyon ka pinch/pan bartav, asal heap —
  kuch measured nahi.
- **Asal screen reader UNTESTED hai.** Editor HUD ka sirf-
  badlaav-par write aur live text ke 7 bug fix code/test level
  par hain; asal screen reader ke saath editor aur export
  chalana abhi baaki hai.
- **Asal speaker UNTESTED hai.** Sound ka phone-speaker sim
  pichhli waves ka hai; asal phone speaker par sunna abhi bhi
  nahi hua.
- **Asal QR scan UNTESTED hai.** Print-qr host allowlist se
  surakshit hai, lekin asal phone camera se screen/chhape
  poster par, tirchhe angle, kam roshni aur ~50 cm doori par
  scan — sab UNTESTED.
- **Asal print UNTESTED hai.** Checklist B&W print sim (233),
  print contrast guard sab 13 pages (238), phone checklist
  print page, print-qr page, score sheet, din checklist, pilot
  invite aur poster — sab print-ready/sim-naape hain, lekin
  asal printer par A4/A5, B&W, Hindi font, margin, tick-box
  aur ek-page fit — kuch chhapa nahi gaya.
- **Asal download/file-picker UNTESTED hai.** Export file aur
  pilot backup ka download/restore test mein prove hai; asal
  phone browser mein download, file-picker se file chunna,
  export kholkar khelna aur restore ka bartav UNTESTED hai.
  Asal clipboard bhi UNTESTED hai — tracker se score-sheet CSV
  copy asal phone browser mein kabhi nahi hui.
- In waves ke naye UNTESTED hisse: rules import notice asal
  creator ke saamne; editor/live-text announcement asal screen
  reader par; checklist aur sab 13 pages ka asal B&W print;
  door index aur entities cap ki gati asal phone par; rules
  warning ki nayi copy asal creator ke saamne; docs sweep ke
  current size daave asal phone ki gati ka saboot nahi hain.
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
   fix hoga. Print contrast guard
   (`docs/PRINT-CONTRAST-GUARD-WAVE35.md`) usi jaanch ki
   taiyaari hai, uska badal nahi.
4. Audit ka silsila jaari rakho: live text mein teen parat tak
   bug mile aur door index ke kinare agli wave mein saaf hue —
   "ek baar fix ho gaya" ko kabhi "ab bug nahi" mat maano.
   Shell headroom flag (53.3 KiB) bhi isi list mein rahega;
   gate/cap badhane ke bajaye shrink/condense hoga.
5. Demo video upload sirf Kunal pass gate ke baad; upload pack
   DRAFT hi rahega jab tak wo pass na de.
6. Jo asal mein ho wahi scorecard mein likho — zeros aur
   toot-phoot samet. Deferred 104/106/107, naye
   genre/account/hosting/subscription, paid pack, itch page
   publish, jam entry aur public lock — sab gate ke baad ya
   alag two-key faisle se. Gate fail ho to pehle product/guide
   fix hoga, extra creators jod kar result dilute nahi hoga.

Board, unchanged: **Users 0 · Revenue ₹0 · Cost ₹0 · Ledger
237/100,000 PASS (Waves 1–35, 3 DEFERRED not counted).**
