# Kheluma — Wave 25–27 Retrospective

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ

**Board: Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 197/100,000 PASS
(Waves 25–27: 182 → 197, Tasks 186–200, 15 PASS, 0 naye DEFERRED;
purane 3 DEFERRED ab bhi deferred)**
Updated: 2026-12-28. Pichla retrospective:
`docs/RETROSPECTIVE-WAVE22-24.md` (ledger 182 par band hua tha,
Waves 1–24 ka hisaab); ye retrospective usi 182 se shuru hota hai.

Kheluma ek maker tool hai. Ye kabhi play-and-earn ya real-money
gaming product nahi hai, aur kisi ko income ka vaada nahi kiya
gaya. Pricing unchanged hai aur kuch bhi sale par nahi hai: free
editor, planned packs ₹199–499, planned bundle ₹999, V1 mein koi
subscription nahi. Ye prices plan hain, sales nahi — revenue ₹0
hai.

## Numbers verify kiye gaye (ledger se, andaza nahi)

`docs/LEDGER.md` aur `CHANGELOG.md` ki Wave 25–27 rows se, aur
coordinator ke merge records se:

- Kul task rows: **200** (Tasks 1–200)
- **PASS: 197** · **DEFERRED: 3** (Tasks 104, 106, 107 — teeno
  Wave 9 ke, is period mein koi naya DEFERRED nahi)
- Waves 25–27 mein naye PASS: 5 + 5 + 5 = **15**
  (182 + 15 = 197 — board number sahi hai)
- Wave 25 merge par coordinator record: ledger 187, **1342
  tests**, commit `edcfa92`. Wave 26 merge par: ledger 192,
  **1419 tests**, commit `a05b575`. Wave 27 merge par: ledger
  197, **1454 tests**, commit `d622107`. Test badhna saboot hai
  ki code par jaanch badhi — ye users, quality-on-phone, ya
  demand ka saboot bilkul nahi hai.

## Per-wave summary — kya bana

| Wave | Focus | Tasks | PASS | Honest note |
| --- | --- | ---: | ---: | --- |
| 25 | QR scan sim/error recovery/tutor FAQ/win share prompt/retrospective | 186–190 | 5 | Share QR scan sim test (`test/share-qr-scan-sim.test.mjs` 11 tests; 6 templates encode→independent decode exact, blur/noise/shift/contrast sim pass, budgets v<=32 size<=145, `docs/SHARE-QR-SCAN-SIM.md`, asal phone scan UNTESTED, pahadi density flag), editor galti recovery dobara jaanch (`test/editor-error-recovery.test.mjs` 29 tests; 4 bug mile aur fix — neeche bug section, `docs/EDITOR-ERROR-RECOVERY-AUDIT.md`), pilot FAQ tutor version Hindi (`docs/PILOT-FAQ-TUTOR-HINDI.md` 11 sawal-jawab Devanagari, gate 0/10 sach, koi fake contact/price nahi, 13 tests), game jeetne par share prompt Hindi (`src/win-share-prompt.js` ek-baar prompt hi/en/hinglish, app/index/styles/sw wiring, 11 tests, real phone UNTESTED), Wave 22–24 retrospective (gate 0/10 sach, sign-off invent nahi, 10 tests). Ledger 182 → 187. |
| 26 | QR small-screen/autosave re-audit/pilot time tracker/game naam/security re-audit | 191–195 | 5 | QR ghana kam chhoti screen (inline QR edge-to-edge poori chaudaai + tap-to-zoom fullscreen, quiet zone pin, EC M review `docs/SHARE-QR-SMALL-SCREEN.md`, 12 tests, asal scan UNTESTED), autosave dobara jaanch (8 asal bug mile aur fix — neeche bug section, 15 tests, `docs/AUTOSAVE-AUDIT-WAVE26.md`, real phone UNTESTED), pilot session time tracker Hindi (`pilot-time-tracker.html` + `src/pilot-time-tracker.js`, 30-min gate bar, milestones/madad, gate-2 verdict, offline zero external, 26 tests, asal tap UNTESTED), game naam Hindi validation sudhaar (80 code-point cap, ZWJ/ZWNJ bache, hidden/bidi reject BAD_NAME trilingual, grapheme-safe truncate, XSS escape verify, 13 tests), security dobara audit (koi High/Critical nahi; 8 findings fix — neeche bug section, 11 tests, `docs/SECURITY-AUDIT-WAVE26.md`). Ledger 187 → 192. |
| 27 | Reserve contact saaf/print-qr scheme/tracker-score-sheet/naam emoji/docs sweep | 196–200 | 5 | Reserve pack third-party contact hatao (`docs/RESERVE-OUTREACH-PACK.md` se 3 contact — 1 phone, 2 email — hataye, naam+website bache, "website se sampark" line; poora repo scan saaf; `test/no-third-party-contact.test.mjs` guard 4 tests), print-qr link scheme check (`print-qr.html` sirf https/http allow, javascript/data/file/userinfo aadi reject Hindi error ke saath, purana QR saaf; 8 tests; asal scan/print UNTESTED, host verify nahi — Low bacha), pilot tracker score sheet jodo (tracker se scorecard-kram CSV row copy + preview, anjaan khaane khaali "haath se bharo", minute neeche kaat, 13 tests; asal tap/clipboard/print UNTESTED), editor naam emoji test + fix (`test/editor-name-emoji.test.mjs` 10 tests; 3 bug mile aur fix — neeche bug section), docs stale sweep (RELEASE-CHECKLIST ka stale wave-range fix; docs-numbers guard mein CURRENT_WAVE + full-suite test-count pin badha, negative check verify). Ledger 192 → 197. |

Teeno waves ka pattern ek hi hai: **dobara jaanch aur pilot
taiyaari** — purane hisso (error recovery, autosave, security,
naam validation) ko phir se audit karke asal bug nikaale gaye,
QR ko scan-sim se chhoti screen tak le jaaya gaya, tutor FAQ aur
time tracker se pilot session ka saaman poora hua, aur public
repo se teesre paksh ke contact saaf hue. Koi naya genre, nayi
mechanic, account, hosting ya subscription nahi ghusa.

## Bug kahani — audit waves mein asal bug mile, yahi jeet hai

Sach pehle: **in teeno waves ki sabse badi jeet naye feature
nahi, mile hue bug hain.** Dobara jaanch ka matlab hi ye tha ki
"ho gaya" maane hue hisse phir khole jaayein — aur woh khaali
nahi nikle:

- **Wave 25, error recovery (Task 187): 4 bug mile aur fix
  hue.** (1) Import/project-load ke baad autosave purane
  project ko overwrite kar sakta tha — adoptGame par autosave
  id reset karke purana project overwrite band hua, sabse
  gambheer bug yahi tha. (2) Import/load ke baad undo purane
  game par le jaata tha — ab undo purana game wapas nahi
  laata. (3) Quota full par purana stale draft banner mein
  aata tha — quota par stale draft hata diya jaata hai.
  (4) Memory fallback par user ko koi chetaavni nahi milti thi
  — ab memory fallback Hindi chetaavni deta hai.
- **Wave 26, autosave re-audit (Task 192): 8 asal bug mile aur
  fix hue.** Inmein sabse gambheer: save chalte hue kiya gaya
  aakhri edit latka reh jaata tha. Baaki mein game badalne par
  overwrite race (Wave 25 wali race ka doosra roop), banner ka
  faisla baaki hote hue edit karne par crash draft jaana,
  bfcache aur visibility flush ke raaste, aur cancel/lastError
  ki purani halat shaamil the. Wave 25 mein autosave theek
  kiya tha, Wave 26 mein usi mein 8 aur bug mile — ye sharm
  ki baat nahi, yahi dobara jaanch ka kaam hai; ek audit ko
  "ab pakka theek hai" kabhi nahi maana gaya.
- **Wave 26, security re-audit (Task 195): koi High/Critical
  nahi, 8 findings fix hue.** Do Medium the: JSON import par
  size cap, aur export ka external scan + CSP. Baaki mein
  index CSP aur SW cache ki hadd shaamil the. "Koi
  High/Critical nahi" ka matlab "surakshit saabit" nahi hai —
  matlab sirf ye hai ki is jaanch mein us star ka kuch nahi
  mila; residual risks audit doc mein likhe hain.
- **Wave 27, naam emoji (Task 199): 3 bug mile aur fix hue.**
  (1) renameProject par BAD_NAME jaanch nahi thi — bidi/
  surrogate wala naam project ko corrupt kar sakta tha, ab
  jaanch lagti hai. (2) Subdivision flag ke tag-sequence
  naam mein bachte nahi the — ab bache rehte hain.
  (3) Tab-warning ka naam kaatna grapheme-safe nahi tha — ab
  grapheme-safe kaat hota hai. Ye Wave 26 ke naam validation
  (Task 194) ka hi aage ka hissa hai: pehle validation bana,
  phir emoji round-trip jaanch mein uske kinare mile.
- **Wave 27, reserve contact saaf (Task 196): bug nahi, galti
  saaf hui.** Public repo ke reserve outreach pack mein teesre
  paksh ke 3 contact (1 phone, 2 email) chhape the — hataye
  gaye, naam+website bache, "website se sampark" line lagi,
  poora repo scan saaf hua aur `no-third-party-contact` guard
  test laga taaki dobara na ghuse. Contact yahan dobara nahi
  chhaape gaye hain — saaf karne ka matlab hi yahi hai.

Ek bacha hua sach: print-qr (Task 197) mein host verify nahi
hota — ye Low finding jaan-boojh kar bacha likha hai, fix ka
daava nahi kiya gaya. Aur shell par: Waves 25–26 mein comment
shrink se headroom wapas bana aur pilot-page modules editor
shell se alag gine gaye, **cap nahi badhaya** gaya; in waves ke
liye ledger mein naya headroom number record nahi hai, isliye
yahan koi number invent nahi kiya gaya.

## Kya deferred raha — aur kya sirf "nahi hua"

**Naye DEFERRED: 0.** Waves 25–27 ke 15 tasks sab PASS hue.
Lekin PASS ka matlab "sab ho gaya" nahi hai; neeche ki cheezein
jaan-boojh kar nahi hui aur ledger/docs mein waisa hi likha hai:

| Cheez | Haalat | Wajah |
| --- | --- | --- |
| Tasks 104 (multi-level), 106 (power-up/double jump), 107 (coin magnet/heart) | Ab bhi **DEFERRED**, count nahi hue | Wave 9 co-boss gate: scope expansion/new mechanic pilot proof se pehle nahi. Is period mein in par kaam nahi hua — ye gate compliance hai, bhool nahi. |
| Demo video upload | **Nahi hua** | Upload pack ab bhi DRAFT hai, Kunal pass gate ke peeche; video kahin upload nahi, koi public link nahi, koi fake link nahi. |
| Naya outreach / follow-up bhejna | Nahi bheja gaya | Pilot replies awaited hain; follow-up timing plan ke hisaab se hi hoga, bina fresh agreement ke koi naya touch nahi, Reddit route band hai. Reserve pack saaf hua hai, bheja kuch nahi gaya. |
| Pilot session / print / scan / tap | Nahi hua | Tutor FAQ (188), time tracker (193) aur tracker-score-sheet jod (198) taiyaar hain; asal session, asal print, asal QR scan aur asal phone tap — kuch nahi hua. |
| Board snapshot cron lagana | Nahi lagaya gaya | Pichhli waves ki taiyaari waisi ki waisi hai; two-key gate ke bina cron nahi lagega. |
| Paid pack / public lock / sale | Gate ke peeche | Pilot gate 0/10 hai (neeche); pricing plan hai, sale nahi, koi payment path nahi khula. |
| Print-qr host verify | **Low bacha** | Scheme jaanch lagi hai, host verify nahi hota — ledger mein bacha likha hai, chhupaya nahi. |
| Final trademark/domain/handle checks | Baaki | "Kheluma" abhi bhi working name hai — legal clearance nahi hua. |

## Captain650 gate compliance

Captain650 co-boss hai; two-key PASS public merges, pricing aur
claims par lagta hai. Is period mein compliance kaam ke scope aur
docs ke shabdon se dikhta hai:

1. **Pilot-serving-only scope gate chala.** Waves 25–27 ke
   saare 15 tasks pilot gate ko serve karte hain (QR scan sim,
   error recovery, tutor FAQ, win share prompt, retrospective,
   QR small-screen, autosave audit, time tracker, naam
   validation, security audit, reserve contact saaf, print-qr
   scheme, tracker-score-sheet, naam emoji, docs sweep). Scope
   expansion ek bhi nahi: 104/106/107 deferred hi rahe, naya
   genre/account/hosting/subscription nahi aaya.
2. **Claims sach rahe.** Tutor FAQ mein gate 0/10 sach aur koi
   fake contact/price nahi, time tracker offline aur sach
   board ke saath, docs sweep ne stale wave-range theek kiya
   aur guard badhaya; koi fake rating, fake user ya earning
   vaada nahi. Descriptor wahi hai: "Kheluma: make 2D games
   in your browser"; play-and-earn positioning kahin nahi.
3. **Pricing unchanged.** ₹199–499 packs / ₹999 bundle plan hi
   hain, kuch sale par nahi gaya, koi payment path nahi khula.
4. **"Taiyaar" ko "ho gaya" nahi likha.** Scan sim ke saath
   "asal phone scan UNTESTED", tracker ke saath "asal tap
   UNTESTED", CSV copy ke saath "asal clipboard UNTESTED",
   print-qr ke saath "host verify nahi (Low bacha)" — har
   jagah saaf likha hai.
5. **Teesre paksh ki jaankari public repo se hati.** Reserve
   pack ke contact hataye gaye aur guard test laga; kisi aur
   ki niji jaankari ko taiyaari ka hissa nahi banaya gaya.
6. **Cap chupke se nahi badha.** Headroom comment shrink se
   bana, cap badha kar aaram nahi liya gaya.

Ek sach ye bhi hai: ledger mein Waves 25–27 ke liye Captain650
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
Waves 25–27 ki taiyaari ne gate ko ek bhi point aage nahi
badhaya, aur ye retrospective aisa daava bhi nahi karta.

| # | Criterion | Target | Actual |
| --- | --- | --- | ---: |
| 1 | Creators jo maker try karein | 10 creators | **0 / 10** |
| 2 | Bina madad 30 minute se kam mein playable game publish | ≥ 7 of 10 | **0 / 10** |
| 3 | Game link share ya kisi aur ka game remix | ≥ 3 of 10 | **0 / 10** |
| 4 | Dusre din second session ke liye wapas | ≥ 2 of 10 | **0 / 10** |
| 5 | Approved payment path se paid commitment | ≥ 1 | **0 / 10** |

- **Users 0. Revenue ₹0. Cost ₹0.** QR sim, bug fix, tutor FAQ,
  time tracker, contact saaf — inmein se kuch bhi kisi
  criterion mein count nahi hota. Outreach, post ki permission,
  live post, like, waitlist, ya "haan, try karunga" bhi nahi.
- **Pilot replies abhi awaited hain** — ek bhi pilot session
  nahi hua, is period mein koi naya outreach nahi bheja gaya.
- Dashboard aur scorecard kabhi disagree karein to scorecard
  rows source of truth hain.

## Honest limits — Waves 25–27 ke baad bhi jo UNTESTED hai

- **Real phone abhi bhi UNTESTED hai.** Ye sabse bada unknown
  hai aur Waves 25–27 mein bhi nahi hata. QR scan sim, autosave
  audit aur win share prompt — sab Node/simulation evidence
  hain; phone par FPS, validate samay, paint feel, autosave ka
  asal bfcache/visibility bartav — kuch measured nahi.
- **Asal screen reader UNTESTED hai.** Naam validation aur
  BAD_NAME trilingual error code/test level par hain; asal
  screen reader ke saath editor chalana abhi baaki hai.
- **Asal speaker UNTESTED hai.** Sound ka phone-speaker sim
  pichhli wave ka hai; asal phone speaker par sunna abhi bhi
  nahi hua.
- **Asal QR scan UNTESTED hai.** Scan sim (186) blur/noise/
  shift/contrast mein decode prove karta hai aur QR chhoti
  screen par bada hua hai (191), lekin asal phone camera se
  screen/chhape poster par, tirchhe angle, kam roshni aur
  ~50 cm doori par scan — sab UNTESTED.
- **Asal print UNTESTED hai.** Print-qr page, score sheet, din
  checklist, pilot invite aur poster — sab print-ready hain,
  lekin asal printer par A4, B&W, font, margin, ek-page fit —
  kuch chhapa nahi gaya.
- **Asal clipboard UNTESTED hai.** Tracker se score-sheet CSV
  row copy (198) test mein prove hai; asal phone browser mein
  clipboard permission aur paste ka bartav UNTESTED hai. Asal
  tap bhi UNTESTED hai — time tracker ke milestone tap asal
  ungli se kabhi nahi hue.
- In waves ke naye UNTESTED hisse: win share prompt ka asal
  jeetne wale par asar; tutor FAQ ka asal tutor ke haath mein;
  naam emoji ka asal phone keyboard se type hona; security
  fixon ka asal hostile file ke saamne bartav.
- Puraane UNTESTED bhi wahi hain: FPS/frame budget real phone
  par, airplane-mode PWA reload, real-browser IndexedDB,
  install prompt, 320px layout hardware par, pinch/pan asal
  ungliyon se, sticky play layout, native share sheet,
  themes/music asal device par (audio autoplay samet), do-tab
  warning asal browser mein, offline install asal phone par,
  draft recovery asal browser crash ke baad. Saara device
  evidence abhi bhi Node tests, fake-DOM, fake-IndexedDB,
  fake-AudioContext aur software rasterizer hai.
- **Koi asal user nahi hai.** Users 0. Bot win, tutorial
  minutes aur validator PASS scripted/estimate hain, insaan ka
  saboot nahi. "Mazedaar hai" jaisa koi daava kahin nahi kiya
  gaya, kyunki kisi ne abhi khela hi nahi.
- **Kuch kamaaya nahi hai.** Revenue ₹0, cost ₹0. Planned pack
  prices (₹199–499, bundle ₹999) pilot gate ke peeche khade
  untested plan hain.

## Agla kadam — pilot proof, aur kuch nahi

Agla kadam naya feature nahi hai. Agla kadam **pilot proof**
hai, aur har kadam pilot ko serve kare:

1. **Pilot replies ka intezaar**; follow-up timing plan ke
   hisaab se hi — bina fresh agreement ke koi naya touch nahi,
   Reddit route band rahega.
2. Pehla session agree hote hi runbook aur din checklist
   (`pilot-day-checklist.html`) se chalao, consent template,
   tutor FAQ aur time tracker ke saath, aur **real-phone check
   pehle session ke andar** — creator ke apne phone par FPS,
   validate samay, airplane reload, IndexedDB, QR scan,
   install, sticky layout, native share, clipboard, sound,
   screen reader jahan mumkin ho. Ye check pilot ka hissa
   hai, formality nahi.
3. Session se pehle invite/poster/score-sheet/checklist ka ek
   asal print aur usi chhape page ka phone scan karke
   print/scan UNTESTED hatao — kagaz par jo toote, wahi pehle
   fix hoga.
4. Audit ka silsila jaari rakho: Wave 25 ke fix ke baad Wave 26
   mein usi autosave mein 8 bug mile the — "ek baar audit ho
   gaya" ko kabhi "ab bug nahi" mat maano. Print-qr ka bacha
   Low (host verify) bhi isi list mein rahega.
5. Demo video upload sirf Kunal pass gate ke baad; upload pack
   DRAFT hi rahega jab tak wo pass na de.
6. Jo asal mein ho wahi scorecard mein likho — zeros aur
   toot-phoot samet. Deferred 104/106/107, naye
   genre/account/hosting/subscription, paid pack, itch page
   publish, jam entry aur public lock — sab gate ke baad ya
   alag two-key faisle se. Gate fail ho to pehle product/guide
   fix hoga, extra creators jod kar result dilute nahi hoga.

Board, unchanged: **Users 0 · Revenue ₹0 · Cost ₹0 · Ledger
197/100,000 PASS (Waves 1–27, 3 DEFERRED not counted).**
