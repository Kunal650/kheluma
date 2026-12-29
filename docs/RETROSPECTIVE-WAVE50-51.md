# Kheluma — Wave 50–51 Retrospective

> **Wave 53 sweep note:** ye retrospective Wave 51 ant ka
> record hai — iske board/size number usi samay ke hain,
> historical hain, badle nahi gaye. Wave 52 integration ho
> gaya hai: current board `docs/BOARD.md` par hai, aur neeche
> "aage kya" mein likha shell headroom / export pin flag
> `docs/PERF-GATE.md` ke Wave 52 re-naap se aage badh gaya hai
> (cap/pin nahi badhaya). Real phone/print/screen-reader ab
> bhi UNTESTED hai.

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ

**Board: Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 317/100,000 PASS
(Waves 50–51: 307 → 317, Tasks 311–320, 10 PASS, 0 naye DEFERRED;
purane 3 DEFERRED ab bhi deferred)**
Updated: 2026-12-29. Pichla retrospective:
`docs/RETROSPECTIVE-WAVE48-49.md` (307 par band hua tha);
ye retrospective usi 307 se shuru hota hai.

Kheluma ek maker tool hai. Ye kabhi play-and-earn ya real-money
gaming product nahi hai, aur kisi ko income ka vaada nahi kiya
gaya. Pricing unchanged hai aur kuch bhi sale par nahi hai: free
editor, planned packs ₹199–499, planned bundle ₹999, V1 mein koi
subscription nahi. Ye prices plan hain, sales nahi — revenue ₹0
hai.

## Numbers verify kiye gaye (ledger se, andaza nahi)

`docs/LEDGER.md` aur `CHANGELOG.md` ki Wave 50–51 rows se, aur
coordinator ke merge record se:

- Kul task rows: **320** (Tasks 1–320)
- **PASS: 317** · **DEFERRED: 3** (Tasks 104, 106, 107 — teeno
  Wave 9 ke, is period mein koi naya DEFERRED nahi)
- Waves 50–51 mein naye PASS: 5 + 5 = **10**
  (307 + 10 = 317 — board number sahi hai)
- Wave 50 ant par 312, tests ka count **2791**; Wave 51 ant par
  317, tests ka count **2838**. Shuruaat (Wave 49 ant) par 307
  aur tests ka count **2735** tha. Gin-ti bhi milti hai:
  Wave 50 ke naye test 17 + 11 + 8 + 8 + 12 = 56
  (2735 + 56 = 2791) aur Wave 51 ke 17 + 10 + 9 + 6 + 5 = 47
  (2791 + 47 = 2838). Test badhna saboot hai ki code par
  jaanch badhi — ye users, quality-on-phone, ya demand ka
  saboot bilkul nahi hai.
- Shell size: Wave 49 ant par total 868.2 KiB, initial
  614.9 KiB aur headroom 51.8 KiB tha. Wave 50 mein total
  867.8 KiB, initial 616.0 KiB, headroom 52.2 KiB hua;
  Wave 51 mein total 868.4 KiB, initial 617.8 KiB, headroom
  51.6 KiB. Shell headroom cap 920 KiB dono waves mein
  unchanged raha — cap nahi badhaya gaya, par sach ye bhi
  hai ki headroom Wave 50 ke 52.2 KiB se kam hokar 51.6 KiB
  raha aur initial badha hai. Load naap Wave 50 mein raw
  595,979 B, gzip 178,905 B; Wave 51 mein raw 597,846 B,
  gzip 179,314 B.
- Export pin is baar bhi nahi badha: pin 106 KiB dono waves
  mein wahi raha. Wave 50 mein demo 100.4 KiB aur largest
  102.4 KiB (pin se 3,675 B neeche, 160 KiB gate se ~58 KiB
  neeche) raha; Wave 51 mein demo 100.9 KiB aur largest
  103.0 KiB (pin se 3,038 B neeche, 160 KiB gate se ~57 KiB
  neeche). Pin badhane ke bajaye comment condense se jagah
  bani — par largest ka 102.1 → 103.0 KiB badhna aur shell
  headroom ka kam hona bhi waisa hi sach hai, ek chhupaya
  nahi gaya.

## Per-wave summary — kya bana

| Wave | Focus | Tasks | PASS | Honest note |
| --- | --- | ---: | ---: | --- |
| 50 | Export stale/share paste aur/sim boolean/print cross-nested aur/retrospective | 311–315 | 5 | Export stale kinare aur fix (`test/export-stale-wave50.test.mjs` 17 tests; runtime 404/khaali module par tooti HTML "safal" download hoti thi, backup-note galat naye game par lag jaata tha — dono fix, stale par download milta hai warning nahi; `docs/EXPORT-STALE-WAVE50.md`; real phone/screen-reader UNTESTED), share paste aur roop CRC (`test/share-paste-wave50.test.mjs` 11 tests; 164 roop jaanche 151 khule, do-link faisla ab CRC karta hai — ek sahi + ek kata khulta hai, do alag sahi game par Hindi wajah, kata/badla kabhi nahi khulta; `docs/SHARE-PASTE-WAVE50.md`; real phone UNTESTED), sim boolean aur fix (`test/sim-boolean-wave50.test.mjs` 8 tests; input 'false' dabaa maana jaata tha, platform active band-roop, HUD show*, won='false' jeet, rule count=true/[5] coerce, haar ke baad winGame, switch rang — sab fix, hash 32c708e1 barkarar; `docs/SIM-BOOLEAN-WAVE50.md`; real phone UNTESTED), print cross-nested aur guard fix (`test/print-cross-nested-wave50.test.mjs` 8 tests; annotation-xml breakout, nested style stylesheet, style ke andar noscript kaccha markup — 3 chhed synthetic saabit karke band, mutation proof asal poster.html, asal page leak koi nahi screen roop untouched; `docs/PRINT-CROSS-NESTED-WAVE50.md`; asal print UNTESTED), Wave 48–49 retrospective (`docs/RETROSPECTIVE-WAVE48-49.md`; gate 0/10 sach, deferred 104/106/107 barkarar, Captain650 sign-off pending sach, UNTESTED list; 12 tests). 307 → 312. |
| 51 | Export runtime fail/share do-link/sim input boolean/print annotation/docs stale sweep | 316–320 | 5 | Export runtime fail aur fix (`test/export-runtime-fail-wave51.test.mjs` 17 tests; 200 HTML/whitespace/partial module par tooti file "safal" download hoti thi, optional sfx/css fail par poora export fail hota tha — ab degraded + self-heal refetch, per-module cache + ek in-flight load + 30s timeout; `docs/EXPORT-RUNTIME-FAIL-WAVE51.md`; real phone UNTESTED), share do-link aur fix (`test/share-do-link-wave51.test.mjs` 10 tests; encoded/QP doosra link aur Roman-chipka bare doosra link chhupa tha, king=g1. nishan match kha jaata tha, budget sab roop milakar 8 — sab fix, do-link faisla CRC se, kata/badla kabhi nahi khulta; `docs/SHARE-DO-LINK-WAVE51.md`; real phone UNTESTED), sim input boolean aur fix (`test/sim-input-boolean-wave51.test.mjs` 9 tests; throwing/mutating getter input hang/disha-badal, keyboard/touch frozen-kharab state throw — snapshotInput + write guard fix, hash 32c708e1 barkarar; `docs/SIM-INPUT-BOOLEAN-WAVE51.md`; real phone UNTESTED), print annotation aur guard fix (`test/print-annotation-wave51.test.mjs` 6 tests; integration point ke andar basefont/bgsound/isindex/frameset guard stack rok kar nakli shield asal maan leta tha — synthetic saabit karke band, mutation proof asal poster.html, asal page leak koi nahi screen roop untouched; `docs/PRINT-ANNOTATION-WAVE51.md`; asal print UNTESTED), docs stale sweep (`test/docs-stale-sweep-wave51.test.mjs` 5 tests; Wave 49/50 chhah docs par supersede note, LOAD duplicate hisaab + sim.js byte + PERF export byte hisaab guard bandhe, mutation proof; `docs/DOCS-STALE-SWEEP-WAVE51.md`; total 868.4 KiB headroom 51.6 KiB cap unchanged, export pin 106 KiB nahi badhaya). 312 → 317. |

Dono waves ka pattern ek hi hai: **pichhli wave ke fix ke kinaron
ki gehri jaanch, aur guard ko dhokha dene wale raaston ka band
hona** — Wave 49 mein export notice async band hua, Wave 50 mein
usi export ke stale kinare par runtime 404 ki tooti file aur
backup-note ka galat game mila, aur Wave 51 mein 200 HTML error
page bhi wahi tooti file deta nikla; share paste Wave 50 mein
164 roop aur do-link CRC faisla aaya aur Wave 51 mein encoded/
bare-chipka doosra link bhi usi faisle mein ginne laga, par CRC
jaanch dono baar barkarar rahi; sim boolean Wave 50 mein input/
HUD/jeet tak gaya aur Wave 51 mein throwing getter aur frozen
keyboard/touch state tak; print guard Wave 50 mein
annotation-xml breakout aur Wave 51 mein integration point ke
andar basefont/isindex band hue. Koi naya genre, nayi mechanic,
account, hosting ya subscription nahi ghusa.

## Bug kahani — fix ke kinare, guard ke chhed

Sach pehle: **in dono waves ki sabse badi jeet naye feature
nahi, pichhle fix ke kinaron par mile bug aur guard ko dhokha
dene wale raaston ka band hona hai.**

- **Wave 50, export stale (Task 311): tooti HTML "safal"
  download hoti thi, fix hua.** Runtime fetch ka `res.ok`
  nahi dekha jaata tha: 404 ka "Not Found" text module
  source ban jaata, ~14 KB ki tooti file size-report ke
  saath download hoti — user ko lagta game export ho gaya,
  file khulti hi nahi. Khaali module par bhi yahi hota tha.
  Saath mein backup-note async import ke baad naya game
  padhta tha, isliye note us naye game par lag jaata jo
  kabhi backup hua hi nahi aur uska reminder chup ho
  jaata. Ab `res.ok === false`/khaali module par throw,
  game note ke pal par pakda jaata hai, aur stale par
  download milta hai warning nahi. Real phone aur real
  screen reader UNTESTED hai.
- **Wave 50, share paste aur roop (Task 312): do-link faisla
  ab CRC karta hai.** 164 roop jaanche gaye, 151 khule
  (Telegram/Discord/Slack wrapper, Hindi danda, redirect/
  intent/LAN, Devanagari ank, QR prefix); band rahe kata/
  badla negative roop, do alag sahi game aur circled-ank
  marker. Ek sahi + ek kata link ho to sahi khulta hai, do
  alag sahi game hon to andaza nahi, Hindi wajah milti hai;
  kata/badla link kabhi nahi khulta. Real phone UNTESTED
  hai — asal chat app mein paste par kya hota hai, ye bhi
  UNTESTED hai.
- **Wave 50, sim boolean (Task 313): 'false' dabaa aur jeet
  maana jaata tha.** Input `right='false'` par khiladi
  chalta tha, `jump='false'` par kudta tha, `won='false'`
  jeet ka text deta tha, rule `count=true` → 1 aur
  `count=[5]` → 5 ban jaata tha, haar ke baad coin-rule
  jeet de sakta tha (won+dead dono). Ab sirf asal `true`
  dabaa/jeet hai, band-flag roop platform/HUD band karte
  hain, aur 180-tick hash `32c708e1` pehle/baad wahi hai —
  normal khel byte-identical hai. Real phone UNTESTED hai.
- **Wave 50, print cross-nested aur (Task 314): teen chhed
  synthetic saabit hue aur band hue.** Annotation-xml
  breakout pop wahi rukta hai (purana guard saare foreign
  tatva gira kar chhupa shield asal maan leta tha), SVG
  style ke andar ka nested style khud bhi stylesheet hai
  (nested print safed rule adrishya tha), aur style ke
  andar noscript ka kaccha markup shield nahi banta.
  Mutation proof asal poster.html par hua; asal page leak
  koi nahi mila, screen roop untouched raha, fix invent
  nahi kiya gaya. Ye naap hai, chhapa kagaz nahi — asal
  print UNTESTED hai.
- **Wave 51, export runtime fail (Task 316): 200 HTML error
  page bhi tooti file "safal" deta tha.** Wave 50 ka
  `res.ok` jaanch 200 wale SPA fallback/captive portal ko
  nahi pakadta tha: `index.html` module ban jaata, syntax-
  error wali file size-report ke saath download hoti.
  Whitespace/comment-only aur partial module (import kiya
  naam gayab) bhi nikal jaata tha. Saath mein optional
  sfx/css fail par poora export fail hota tha, aur ek
  module fail par retry sab dobara fetch karta tha. Ab
  content-type/body/export-naam jaanch, optional hissa
  degraded + self-heal refetch, per-module cache + ek
  in-flight load + 30s timeout hai; CSP seema doc mein
  sach likhi hai (syntax-check `new Function` se nahi,
  editor CSP use rok deta). Real phone UNTESTED hai.
- **Wave 51, share do-link (Task 317): doosra link chhupa
  tha, andaza lag jaata tha.** Encoded/QP doosra link aur
  Roman-chipka bare doosra link plain link ke saath gina
  hi nahi jaata tha — do alag sahi game par pehla khul
  jaata tha, aur plain kata + encoded sahi khulta hi nahi
  tha. `king=g1.` mein nishan match `g=g1.` poora kha
  jaata tha, isliye saaf `g1....` kabhi milta hi nahi tha.
  Ab sab roop ek hi CRC faisle mein gine jaate hain,
  budget sab roop milakar 8 hai, aur kata/badla link
  kabhi nahi khulta. Real phone UNTESTED hai.
- **Wave 51, sim input boolean (Task 318): throwing getter
  khel hang karta tha.** Throwing getter/proxy input par
  `stepSim` throw karta tha, tick bhi nahi badhta tha —
  frame loop mein khel ruk jaata. Mutating getter ek hi
  frame ke substep mein disha badal sakta tha. Keyboard/
  touch frozen-kharab state par handler `TypeError` throw
  karta tha. Ab input ek baar snapshot hota hai (har field
  sirf asal `true`, throw par woh field `false`), write
  guard frozen par chup-chaap skip karta hai, aur normal
  hash pin barkarar hai. Real phone UNTESTED hai.
- **Wave 51, print annotation (Task 319): integration point
  ke andar nakli shield asal maan liya jaata tha.**
  Basefont/bgsound/isindex/frameset guard stack rok dete
  the, isliye `</desc>`/`</mtext>` unke peeche ignore ho
  jaata tha aur integration khula reh jaata tha — uske
  baad wala foreign shield aur CDATA ke peeche chhupa
  shield asal maan liya jaata tha, jabki kagaz par safed
  chhapta. Chhed synthetic saabit karke band hua,
  mutation proof hua; asal page leak koi nahi mila, fix
  invent nahi kiya gaya. Asal print UNTESTED hai.
- **Wave 51, docs stale sweep (Task 320): stale daave phir
  mile, fix hue.** Wave 49/50 ke chhah docs supersede ho
  chuke the par note nahi tha (export-shrink pin fail,
  platform active band-flag, do-link duplicate pin, print
  namespace model, do integration haalat). Guard bhi sakht
  hua: LOAD duplicate hisaab, sim.js byte aur PERF export
  byte hisaab ab constants se bandhe hain, mutation proof
  ke saath. Sach ye bhi hai ki shell total Wave 49 ke
  868.2 KiB se 868.4 KiB hua (headroom 51.8 → 51.6 KiB,
  cap unchanged) aur largest 102.1 → 103.0 KiB badha, par
  export pin 106 KiB nahi badhaya gaya — dono sach ek
  saath likhe hain, ek chhupaya nahi gaya.

## Kya deferred raha — aur kya sirf "nahi hua"

**Naye DEFERRED: 0.** Waves 50–51 ke 10 tasks sab PASS hue.
Lekin PASS ka matlab "sab ho gaya" nahi hai; neeche ki cheezein
jaan-boojh kar nahi hui aur ledger/docs mein waisa hi likha hai:

| Cheez | Haalat | Wajah |
| --- | --- | --- |
| Tasks 104 (multi-level), 106 (power-up/double jump), 107 (coin magnet/heart) | Ab bhi **DEFERRED**, count nahi hue | Wave 9 co-boss gate: scope expansion/new mechanic pilot proof se pehle nahi. Is period mein in par kaam nahi hua — ye gate compliance hai, bhool nahi. |
| Demo video upload | **Nahi hua** | Upload pack ab bhi DRAFT hai, Kunal pass gate ke peeche; video kahin upload nahi, koi public link nahi, koi fake link nahi. |
| Naya outreach / follow-up bhejna | Nahi bheja gaya | Pilot replies awaited hain; follow-up timing plan ke hisaab se hi hoga, bina fresh agreement ke koi naya touch nahi, Reddit route band hai. |
| Pilot session / phone jaanch / print / scan / download | Nahi hua | Export stale/runtime fix, share do-link aur print guard taiyaar hain; asal session, asal phone jaanch, asal print, asal QR scan aur asal phone download — kuch nahi hua. |
| Board snapshot cron lagana | Nahi lagaya gaya | Pichhli waves ki taiyaari waisi ki waisi hai; two-key gate ke bina cron nahi lagega. |
| Paid pack / public lock / sale | Gate ke peeche | Pilot gate 0/10 hai (neeche); pricing plan hai, sale nahi, koi payment path nahi khula. |
| Shell size / export pin | **Khula flag, cap unchanged, pin nahi badha** | Shell total 868.2 → 868.4 KiB, headroom 51.8 → 51.6 KiB, cap 920 KiB unchanged; export pin 106 KiB dono waves mein wahi, largest 102.1 → 103.0 KiB, 160 KiB gate se ~57 KiB neeche. Shell headroom ka kam hona aur largest ka badhna khula flag hai, band nahi. |
| Final trademark/domain/handle checks | Baaki | "Kheluma" abhi bhi working name hai — legal clearance nahi hua. |

## Captain650 gate compliance

Captain650 co-boss hai; two-key PASS public merges, pricing aur
claims par lagta hai. Is period mein compliance kaam ke scope aur
docs ke shabdon se dikhta hai:

1. **Pilot-serving-only scope gate chala.** Waves 50–51 ke
   saare 10 tasks pilot gate ko serve karte hain (export
   stale, share paste aur, sim boolean, print cross-nested
   aur, retrospective, export runtime fail, share do-link,
   sim input boolean, print annotation, docs stale sweep).
   Scope expansion ek bhi nahi: 104/106/107 deferred hi
   rahe, naya genre/account/hosting/subscription nahi aaya.
2. **Claims sach rahe.** Retrospective mein gate 0/10 sach,
   docs sweep ne supersede note sach kiye, export runtime
   fail mein CSP seema khuli likhi hai, share do-link mein
   chhupa doosra game andaze se nahi khulta, shell
   headroom ka kam hona aur export pin ka na badhna dono
   khule likhe gaye; koi fake rating, fake user ya earning
   vaada nahi. Descriptor wahi hai: "Kheluma: make 2D games
   in your browser"; play-and-earn positioning kahin nahi.
3. **Pricing unchanged.** ₹199–499 packs / ₹999 bundle plan hi
   hain, kuch sale par nahi gaya, koi payment path nahi khula.
4. **"Taiyaar" ko "ho gaya" nahi likha.** Print guard ke saath
   "asal print UNTESTED", export/share fix ke saath "real
   screen-reader UNTESTED", sim boolean ke saath "real
   phone UNTESTED" — har jagah saaf likha hai. Jahan asal
   page leak nahi mila (print cross-nested/annotation)
   wahan bhi waisa hi likha, fix invent nahi kiya gaya.
5. **Gate/cap chupke se nahi badha.** Shell cap 920 KiB wahi
   raha aur export pin 106 KiB bhi wahi raha; jagah comment
   condense se bani. Shell headroom kam hua aur largest
   badha to woh bhi naap ke saath khula likha hai — chupke
   se nahi.

Ek sach ye bhi hai: ledger mein Waves 50–51 ke liye Captain650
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
Waves 50–51 ki taiyaari ne gate ko ek bhi point aage nahi
badhaya, aur ye retrospective aisa daava bhi nahi karta.

| # | Criterion | Target | Actual |
| --- | --- | --- | ---: |
| 1 | Creators jo maker try karein | 10 creators | **0 / 10** |
| 2 | Bina madad 30 minute se kam mein playable game publish | ≥ 7 of 10 | **0 / 10** |
| 3 | Game link share ya kisi aur ka game remix | ≥ 3 of 10 | **0 / 10** |
| 4 | Dusre din second session ke liye wapas | ≥ 2 of 10 | **0 / 10** |
| 5 | Approved payment path se paid commitment | ≥ 1 | **0 / 10** |

- **Users 0. Revenue ₹0. Cost ₹0.** Export stale/runtime fix,
  share paste/do-link, print guard, sim boolean, docs sweep
  — inmein se kuch bhi kisi criterion mein count nahi hota.
  Outreach, post ki permission, live post, like, waitlist,
  ya "haan, try karunga" bhi nahi.
- **Pilot replies abhi awaited hain** — ek bhi pilot session
  nahi hua, is period mein koi naya outreach nahi bheja gaya.
- Dashboard aur scorecard kabhi disagree karein to scorecard
  rows source of truth hain.

## Honest limits — Waves 50–51 ke baad bhi jo UNTESTED hai

- **Real phone abhi bhi UNTESTED hai.** Ye sabse bada unknown
  hai aur Waves 50–51 mein bhi nahi hata. Export stale/
  runtime fix, share paste/do-link, sim boolean — sab
  Node/simulation evidence hain; phone par FPS, validate
  samay, paint feel, asal ungliyon ka pinch/pan bartav,
  asal heap — kuch measured nahi.
- **Asal screen reader UNTESTED hai.** Pages, card, aria label,
  select aur export notice ka sahi `lang`
  (`hi-Latn`/`hi`/`en`) code/test level par hai; asal screen
  reader (TalkBack/VoiceOver/NVDA) ke saath editor, pages,
  share landing aur export chalana abhi baaki hai.
- **Asal speaker UNTESTED hai.** Sound ka phone-speaker sim
  pichhli waves ka hai; asal phone speaker par sunna abhi bhi
  nahi hua.
- **Asal QR scan UNTESTED hai.** Print-qr host allowlist se
  surakshit hai, lekin asal phone camera se screen/chhape
  poster par, tirchhe angle, kam roshni aur ~50 cm doori par
  scan — sab UNTESTED.
- **Asal print UNTESTED hai.** Print guard cross-nested/
  annotation naap taiyaar hain, phone checklist print page,
  print-qr page, score sheet, din checklist, pilot invite aur
  poster print-ready/sim-naape hain, lekin asal printer par
  A4/A5, B&W, Hindi font, margin, tick-box aur ek-page fit —
  kuch chhapa nahi gaya.
- **Asal download/file-picker UNTESTED hai.** Export file aur
  pilot backup ka download/restore test mein prove hai; asal
  phone browser mein download, file-picker se file chunna,
  export kholkar khelna aur restore ka bartav UNTESTED hai.
  Asal clipboard bhi UNTESTED hai — tracker se score-sheet CSV
  copy aur share link copy-paste asal phone browser/chat app
  mein kabhi nahi hui.
- In waves ke naye UNTESTED hisse: export stale/runtime fail
  ka asal phone download, asal captive portal/SPA-fallback
  server aur dheema network timeout; share do-link ka asal
  chat app mein paste bartav; print guard ke naape pages ka
  asal B&W print; sim boolean asal creator ke kharab data
  ke saamne; docs sweep ke current size daave asal phone ki
  gati ka saboot nahi hain.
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
   fix hoga. Print guard (`docs/PRINT-ANNOTATION-WAVE51.md`)
   usi jaanch ki taiyaari hai, uska badal nahi.
4. Audit ka silsila jaari rakho: export stale/runtime, share
   paste/do-link, print guard aur sim boolean mein har parat
   par naya kinara/chhed mila — "ek baar fix ho gaya" ko
   kabhi "ab bug nahi" mat maano. Shell headroom flag
   (51.6 KiB) aur export pin (106 KiB, largest 103.0 KiB)
   bhi isi list mein rahenge; gate/cap badhane ke bajaye
   shrink/condense hoga, aur pin badhe to consciously, naap
   ke saath.
5. Demo video upload sirf Kunal pass gate ke baad; upload pack
   DRAFT hi rahega jab tak wo pass na de.
6. Jo asal mein ho wahi scorecard mein likho — zeros aur
   toot-phoot samet. Deferred 104/106/107, naye
   genre/account/hosting/subscription, paid pack, itch page
   publish, jam entry aur public lock — sab gate ke baad ya
   alag two-key faisle se. Gate fail ho to pehle product/guide
   fix hoga, extra creators jod kar result dilute nahi hoga.

Board, unchanged: **Users 0 · Revenue ₹0 · Cost ₹0 · Ledger
317/100,000 PASS (Waves 1–51, 3 DEFERRED not counted).**
