# Kheluma — Wave 52–53 Retrospective

> **Wave 55 sweep note:** ye retrospective Wave 53 ant ka
> record hai — iske board/size number usi samay ke hain,
> historical hain, badle nahi gaye. Wave 54 integration ho
> gaya hai: current board `docs/BOARD.md` par hai, aur
> neeche "agla kadam" mein likha shell headroom / export
> pin flag `docs/PERF-GATE.md` ke Wave 54 re-naap se aage
> badh gaya hai (export shrink + comment shrink, cap/pin
> nahi badhaya). Real phone/print/screen-reader ab bhi
> UNTESTED hai.

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ

**Board: Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 327/100,000 PASS
(Waves 52–53: 317 → 327, Tasks 321–330, 10 PASS, 0 naye DEFERRED;
purane 3 DEFERRED ab bhi deferred)**
Updated: 2026-12-29. Pichla retrospective:
`docs/RETROSPECTIVE-WAVE50-51.md` (317 par band hua tha);
ye retrospective usi 317 se shuru hota hai.

Kheluma ek maker tool hai. Ye kabhi play-and-earn ya real-money
gaming product nahi hai, aur kisi ko income ka vaada nahi kiya
gaya. Pricing unchanged hai aur kuch bhi sale par nahi hai: free
editor, planned packs ₹199–499, planned bundle ₹999, V1 mein koi
subscription nahi. Ye prices plan hain, sales nahi — revenue ₹0
hai.

## Numbers verify kiye gaye (ledger se, andaza nahi)

`docs/LEDGER.md` aur `CHANGELOG.md` ki Wave 52–53 rows se, aur
coordinator ke merge record se:

- Kul task rows: **330** (Tasks 1–330)
- **PASS: 327** · **DEFERRED: 3** (Tasks 104, 106, 107 — teeno
  Wave 9 ke, is period mein koi naya DEFERRED nahi)
- Waves 52–53 mein naye PASS: 5 + 5 = **10**
  (317 + 10 = 327 — board number sahi hai)
- Wave 52 ant par 322, tests ka count **2887**; Wave 53 ant par
  327, tests ka count **2934**. Shuruaat (Wave 51 ant) par 317
  aur tests ka count **2838** tha. Gin-ti bhi milti hai:
  Wave 52 ke naye test 15 + 7 + 9 + 6 + 12 = 49
  (2838 + 49 = 2887) aur Wave 53 ke 17 + 9 + 10 + 6 + 5 = 47
  (2887 + 47 = 2934). Test badhna saboot hai ki code par
  jaanch badhi — ye users, quality-on-phone, ya demand ka
  saboot bilkul nahi hai.
- Shell size: Wave 51 ant par total 868.4 KiB, initial
  617.8 KiB aur headroom 51.6 KiB tha. Wave 52 mein total
  867.5 KiB, initial 615.4 KiB, headroom 52.5 KiB hua
  (palette icons pixel-exact ~6.4 KiB chhote, gzip-sum
  190.1 KiB, gzip cap 240 → 235 KiB re-tighten);
  Wave 53 mein total 867.5 KiB, initial 615.3 KiB, headroom
  52.5 KiB raha (comment condense + blank-line shrink
  6,233 B, gzip-sum 190.2 KiB). Shell headroom cap 920 KiB
  dono waves mein unchanged raha — cap nahi badhaya gaya.
  Load naap Wave 52 mein raw 600,520 B, gzip 179,551 B;
  Wave 53 mein raw 600,476 B, gzip 179,619 B.
- Export pin is baar bhi nahi badha: pin 106 KiB dono waves
  mein wahi raha. Wave 52 mein demo 101.3 KiB aur largest
  103.4 KiB (pin se 2,702 B neeche, 160 KiB gate se ~57 KiB
  neeche) raha; Wave 53 mein demo 102.7 KiB aur largest
  104.8 KiB (pin se sirf 1,203 B neeche, 160 KiB gate se
  ~55 KiB neeche). Pin badhane ke bajaye shrink se jagah
  bani — par largest ka 103.0 → 104.8 KiB badhna aur pin se
  doori ka 3,038 B se 1,203 B reh jaana bhi waisa hi sach
  hai, ek chhupaya nahi gaya. Ye khula flag hai: agle
  badhaav par shrink ya conscious pin faisla lagega.

## Per-wave summary — kya bana

| Wave | Focus | Tasks | PASS | Honest note |
| --- | --- | ---: | ---: | --- |
| 52 | Export degraded/share budget/sim snapshot/print basefont/retrospective | 321–325 | 5 | Export degraded aur fix (`test/export-degraded-wave52.test.mjs` 15 tests; degraded export chup tha — awaaz/style gayab, notice khaali — toota sfx stub ghusta/poora export fail karta tha, comment-only css cache zehreela self-heal kabhi nahi; teeno fix, degraded notice teeno bhasha, heal/partial/stale pin; `docs/EXPORT-DEGRADED-WAVE52.md`; real phone/screen-reader UNTESTED), share budget aur fix (`test/share-budget-wave52.test.mjs` 7 tests; percent-encoded g1 aur g-space roop candidate ginati se bahar the — doosra sahi game chhup jaata tha — budget wajah jhoothi thi; sab fix, kata/badla 9th par bhi kabhi nahi khulta, CRC pin barkarar; `docs/SHARE-BUDGET-WAVE52.md`; real phone UNTESTED), sim snapshot aur fix (`test/sim-snapshot-wave52.test.mjs` 9 tests; keyboard+touch ek action dabaye hon to ek ka release doosre ka daba bhi band kar deta tha — saajha holder registry fix app+exporter, snapshot kinare pin, hash 32c708e1 barkarar; `docs/SIM-SNAPSHOT-WAVE52.md`; real phone UNTESTED), print basefont aur guard fix (`test/print-basefont-wave52.test.mjs` 6 tests; 5 chhed-parivaar synthetic saabit karke band — xmp/li/dd/dt/search p-band, rb/rtc implied end, table-tatva seema, frame void/src nested, p-scope — mutation proof asal poster.html, asal page leak koi nahi, screen roop untouched; `docs/PRINT-BASEFONT-WAVE52.md`; asal print UNTESTED), Wave 50–51 retrospective (`docs/RETROSPECTIVE-WAVE50-51.md`; gate 0/10 sach, deferred 104/106/107 barkarar, Captain650 sign-off pending sach, UNTESTED list; 12 tests). 317 → 322. |
| 53 | Export degraded notice/share encoded/input holder/print p-band/docs stale sweep | 326–330 | 5 | Export degraded notice aur fix (`test/export-degraded-notice-wave53.test.mjs` 17 tests; external-ref css/toota required module cache mein zehreela atak jaata tha, self-heal kabhi nahi — badSources se culprit cache khaali, notice bhasha/heal/stale/aria-live pin; `docs/EXPORT-DEGRADED-NOTICE-WAVE53.md`; real phone/screen-reader UNTESTED), share encoded aur fix (`test/share-encoded-wave53.test.mjs` 9 tests; %0B/%0C/%A0 ginati se bahar doosra game chhupata tha, percent-colon/fullwidth/unicode encoded/shabd-chipka bare/tehra-encoded chup editor — sab fix, kata/badla kabhi nahi khulta, CRC pin barkarar; `docs/SHARE-ENCODED-WAVE53.md`; real phone UNTESTED), input holder aur fix (`test/input-holder-wave53.test.mjs` 10 tests; blur/visibility par daba atka rehta tha, ek button par do ungliyan ek ke uthne se doosri band, setInputHeld primitive throw — teeno fix, hash 32c708e1 barkarar; `docs/INPUT-HOLDER-WAVE53.md`; real phone UNTESTED), print p-band aur guard fix (`test/print-p-band-wave53.test.mjs` 6 tests; caption band/table-ke-andar-table/select-in-table/plaintext chhed synthetic saabit karke band, mutation proof asal poster.html, asal page leak koi nahi, screen roop untouched; `docs/PRINT-P-BAND-WAVE53.md`; asal print UNTESTED), docs stale sweep (`test/docs-stale-sweep-wave53.test.mjs` 5 tests; Wave 51/52 nau docs par supersede/integration note, PERF duplicate/lazy-naam/frame + README/RELEASE/OFFLINE rounding guard bandhe, mutation proof 6/6; `docs/DOCS-STALE-SWEEP-WAVE53.md`; total 867.5 KiB headroom 52.5 KiB cap unchanged, export pin 106 KiB nahi badhaya). 322 → 327. |

Dono waves ka pattern ek hi hai: **pichhli wave ke fix ke kinaron
ki gehri jaanch, aur guard ko dhokha dene wale raaston ka band
hona** — Wave 51 mein export degraded + self-heal aaya, Wave 52
mein degraded export ka chup rehna aur comment-only css ka
zehreela cache mila, aur Wave 53 mein external-ref css aur toota
required module bhi usi zehreelay cache mein atka nikla; share
budget Wave 52 mein percent-encoded/g-space roop ginati mein
aaye aur Wave 53 mein %0B/%0C/%A0, fullwidth/unicode encoded aur
tehra-encoded bhi usi faisle mein ginne lage, par CRC jaanch
dono baar barkarar rahi; sim snapshot Wave 52 mein keyboard+touch
saajha holder aaya aur Wave 53 mein blur/visibility par atka daba
aur do ungliyon wala holder band hua; print guard Wave 52 mein
p-band/rb-rtc/table seema aur Wave 53 mein caption band aur
table-ke-andar-table band hue. Koi naya genre, nayi mechanic,
account, hosting ya subscription nahi ghusa.

## Bug kahani — fix ke kinare, guard ke chhed

Sach pehle: **in dono waves ki sabse badi jeet naye feature
nahi, pichhle fix ke kinaron par mile bug aur guard ko dhokha
dene wale raaston ka band hona hai.**

- **Wave 52, export degraded (Task 321): degraded export chup
  tha, fix hua.** Optional sfx/css fail par file download ho
  jaati thi par awaaz/style gayab hone ki khabar notice mein
  khaali rehti thi — user ko pata hi nahi chalta tha ki
  export aadha hai. Toota sfx stub file mein ghus jaata tha
  ya poora export fail kar deta tha, aur comment-only css
  cache mein zehreela atak jaata tha, self-heal kabhi nahi
  hota tha. Ab degraded notice teeno bhasha mein sach bolta
  hai, toota stub band hai, aur zehreela cache heal hota
  hai; heal/partial/stale pin hain. Real phone aur real
  screen reader UNTESTED hai.
- **Wave 52, share budget (Task 322): doosra sahi game
  chhup jaata tha.** Percent-encoded `g1` aur g-space roop
  candidate ginati se bahar the, isliye do alag sahi game
  hon to doosra dikhta hi nahi tha aur pehla andaze se khul
  jaata tha; budget khatm hone ki wajah bhi jhoothi thi.
  Ab sab roop ek hi ginati aur CRC faisle mein hain, wajah
  sach hai, aur kata/badla link 9th candidate par bhi kabhi
  nahi khulta — CRC pin barkarar hai. Real phone UNTESTED
  hai — asal chat app mein paste par kya hota hai, ye bhi
  UNTESTED hai.
- **Wave 52, sim snapshot (Task 323): ek ka release doosre
  ka daba band kar deta tha.** Keyboard aur touch ek hi
  action dabaye hon to kisi ek ke chhodne par action band
  ho jaata tha, jabki doosra abhi dabaye hue tha — khel
  beech mein ruk jaata. Ab saajha holder registry hai
  (app+exporter dono), snapshot kinare pin hain, aur hash
  `32c708e1` barkarar hai — normal khel byte-identical hai.
  Real phone UNTESTED hai.
- **Wave 52, print basefont aur (Task 324): paanch
  chhed-parivaar synthetic saabit hue aur band hue.**
  Xmp/li/dd/dt/search p-band, rb/rtc implied end,
  table-tatva seema, frame void/src nested aur p-scope —
  guard in kinaron par nakli shield asal maan sakta tha.
  Mutation proof asal poster.html par hua; asal page leak
  koi nahi mila, screen roop untouched raha, fix invent
  nahi kiya gaya. Ye naap hai, chhapa kagaz nahi — asal
  print UNTESTED hai.
- **Wave 53, export degraded notice (Task 326): zehreela
  cache self-heal rokta tha.** External-ref css aur toota
  required module cache mein zehreela atak jaata tha: server
  theek ho jaane par bhi retry wahi toota hissa uthaata aur
  export phir fail/degraded rehta — self-heal kabhi nahi
  hota tha. Ab badSources se culprit ka cache khaali hota
  hai aur agla prayas sach mein heal karta hai; notice ki
  bhasha, heal, stale aur aria-live bartav pin hai. Real
  phone aur real screen reader UNTESTED hai.
- **Wave 53, share encoded (Task 327): encoded roop doosra
  game chhupata tha.** %0B/%0C/%A0 wale roop ginati se bahar
  the, percent-colon/fullwidth/unicode encoded aur
  shabd-chipka bare roop par editor chup rehta tha, aur
  tehra-encoded link par wajah nahi milti thi. Ab sab roop
  ek hi CRC faisle mein gine jaate hain, wajah sach milti
  hai, aur kata/badla link kabhi nahi khulta — CRC pin
  barkarar hai. Real phone UNTESTED hai.
- **Wave 53, input holder (Task 328): daba atka rehta tha.**
  Blur/visibility badalne par daba hua action atka rehta
  tha — khiladi bina dabaye chalta rehta. Ek button par do
  ungliyan hon to ek ke uthne se doosri ka daba bhi band
  ho jaata tha, aur `setInputHeld` primitive state par
  throw karta tha. Ab teeno fix hain aur normal hash
  `32c708e1` barkarar hai. Real phone UNTESTED hai — asal
  ungliyon ka bartav abhi naapa nahi gaya.
- **Wave 53, print p-band (Task 329): caption/table kinare
  nakli shield asal maan lete the.** Caption band,
  table-ke-andar-table, select-in-table aur plaintext
  kinaron par guard stack ulta-pulta ho jaata tha, isliye
  uske peeche chhupa shield asal maan liya jaata tha,
  jabki kagaz par safed chhapta. Chhed synthetic saabit
  karke band hue, mutation proof hua; asal page leak koi
  nahi mila, fix invent nahi kiya gaya. Asal print
  UNTESTED hai.
- **Wave 53, docs stale sweep (Task 330): stale daave phir
  mile, fix hue.** Wave 51/52 ke nau docs supersede/
  integration ho chuke the par note nahi tha. Guard bhi
  sakht hua: PERF duplicate/lazy-naam/frame hisaab aur
  README/RELEASE/OFFLINE rounding ab constants se bandhe
  hain, mutation proof 6/6 ke saath. Sach ye bhi hai ki
  shell total 867.5 KiB aur headroom 52.5 KiB raha (cap
  unchanged) aur largest 103.4 → 104.8 KiB badha, par export
  pin 106 KiB nahi badhaya gaya — dono sach ek saath likhe
  hain, ek chhupaya nahi gaya.

## Kya deferred raha — aur kya sirf "nahi hua"

**Naye DEFERRED: 0.** Waves 52–53 ke 10 tasks sab PASS hue.
Lekin PASS ka matlab "sab ho gaya" nahi hai; neeche ki cheezein
jaan-boojh kar nahi hui aur ledger/docs mein waisa hi likha hai:

| Cheez | Haalat | Wajah |
| --- | --- | --- |
| Tasks 104 (multi-level), 106 (power-up/double jump), 107 (coin magnet/heart) | Ab bhi **DEFERRED**, count nahi hue | Wave 9 co-boss gate: scope expansion/new mechanic pilot proof se pehle nahi. Is period mein in par kaam nahi hua — ye gate compliance hai, bhool nahi. |
| Demo video upload | **Nahi hua** | Upload pack ab bhi DRAFT hai, Kunal pass gate ke peeche; video kahin upload nahi, koi public link nahi, koi fake link nahi. |
| Naya outreach / follow-up bhejna | Nahi bheja gaya | Pilot replies awaited hain; follow-up timing plan ke hisaab se hi hoga, bina fresh agreement ke koi naya touch nahi, Reddit route band hai. |
| Pilot session / phone jaanch / print / scan / download | Nahi hua | Export degraded/notice fix, share budget/encoded aur print guard taiyaar hain; asal session, asal phone jaanch, asal print, asal QR scan aur asal phone download — kuch nahi hua. |
| Board snapshot cron lagana | Nahi lagaya gaya | Pichhli waves ki taiyaari waisi ki waisi hai; two-key gate ke bina cron nahi lagega. |
| Paid pack / public lock / sale | Gate ke peeche | Pilot gate 0/10 hai (neeche); pricing plan hai, sale nahi, koi payment path nahi khula. |
| Shell size / export pin | **Khula flag, cap unchanged, pin nahi badha** | Shell total 868.4 → 867.5 KiB, headroom 51.6 → 52.5 KiB, cap 920 KiB unchanged; export pin 106 KiB dono waves mein wahi, largest 103.0 → 104.8 KiB, pin se sirf 1,203 B neeche, 160 KiB gate se ~55 KiB neeche. Largest ka badhna aur pin se doori ka ghatna khula flag hai, band nahi. |
| Final trademark/domain/handle checks | Baaki | "Kheluma" abhi bhi working name hai — legal clearance nahi hua. |

## Captain650 gate compliance

Captain650 co-boss hai; two-key PASS public merges, pricing aur
claims par lagta hai. Is period mein compliance kaam ke scope aur
docs ke shabdon se dikhta hai:

1. **Pilot-serving-only scope gate chala.** Waves 52–53 ke
   saare 10 tasks pilot gate ko serve karte hain (export
   degraded, share budget, sim snapshot, print basefont,
   retrospective, export degraded notice, share encoded,
   input holder, print p-band, docs stale sweep).
   Scope expansion ek bhi nahi: 104/106/107 deferred hi
   rahe, naya genre/account/hosting/subscription nahi aaya.
2. **Claims sach rahe.** Retrospective mein gate 0/10 sach,
   docs sweep ne supersede/integration note sach kiye,
   share budget/encoded mein chhupa doosra game andaze se
   nahi khulta, budget wajah sach hui, shell headroom ka
   sudhar aur export largest ka badhna dono khule likhe
   gaye; koi fake rating, fake user ya earning vaada nahi.
   Descriptor wahi hai: "Kheluma: make 2D games in your
   browser"; play-and-earn positioning kahin nahi.
3. **Pricing unchanged.** ₹199–499 packs / ₹999 bundle plan hi
   hain, kuch sale par nahi gaya, koi payment path nahi khula.
4. **"Taiyaar" ko "ho gaya" nahi likha.** Print guard ke saath
   "asal print UNTESTED", export/share fix ke saath "real
   screen-reader UNTESTED", sim snapshot/input holder ke
   saath "real phone UNTESTED" — har jagah saaf likha hai.
   Jahan asal page leak nahi mila (print basefont/p-band)
   wahan bhi waisa hi likha, fix invent nahi kiya gaya.
5. **Gate/cap chupke se nahi badha.** Shell cap 920 KiB wahi
   raha, gzip cap ulta 240 → 235 KiB re-tighten hua, aur
   export pin 106 KiB bhi wahi raha; jagah palette icons
   chhote karke aur comment condense se bani. Largest pin
   ke paas aaya (1,203 B doori) to woh bhi naap ke saath
   khula likha hai — chupke se nahi.

Ek sach ye bhi hai: ledger mein Waves 52–53 ke liye Captain650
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
Waves 52–53 ki taiyaari ne gate ko ek bhi point aage nahi
badhaya, aur ye retrospective aisa daava bhi nahi karta.

| # | Criterion | Target | Actual |
| --- | --- | --- | ---: |
| 1 | Creators jo maker try karein | 10 creators | **0 / 10** |
| 2 | Bina madad 30 minute se kam mein playable game publish | ≥ 7 of 10 | **0 / 10** |
| 3 | Game link share ya kisi aur ka game remix | ≥ 3 of 10 | **0 / 10** |
| 4 | Dusre din second session ke liye wapas | ≥ 2 of 10 | **0 / 10** |
| 5 | Approved payment path se paid commitment | ≥ 1 | **0 / 10** |

- **Users 0. Revenue ₹0. Cost ₹0.** Export degraded/notice
  fix, share budget/encoded, print guard, sim snapshot/
  input holder, docs sweep — inmein se kuch bhi kisi
  criterion mein count nahi hota. Outreach, post ki
  permission, live post, like, waitlist, ya "haan, try
  karunga" bhi nahi.
- **Pilot replies abhi awaited hain** — ek bhi pilot session
  nahi hua, is period mein koi naya outreach nahi bheja gaya.
- Dashboard aur scorecard kabhi disagree karein to scorecard
  rows source of truth hain.

## Honest limits — Waves 52–53 ke baad bhi jo UNTESTED hai

- **Real phone abhi bhi UNTESTED hai.** Ye sabse bada unknown
  hai aur Waves 52–53 mein bhi nahi hata. Export degraded/
  notice fix, share budget/encoded, sim snapshot/input
  holder — sab Node/simulation evidence hain; phone par
  FPS, validate samay, paint feel, asal ungliyon ka
  pinch/pan bartav, asal heap — kuch measured nahi.
- **Asal screen reader UNTESTED hai.** Pages, card, aria label,
  select aur export degraded notice ka sahi `lang`
  (`hi-Latn`/`hi`/`en`) aur aria-live bartav code/test level
  par hai; asal screen reader (TalkBack/VoiceOver/NVDA) ke
  saath editor, pages, share landing aur export chalana
  abhi baaki hai.
- **Asal speaker UNTESTED hai.** Sound ka phone-speaker sim
  pichhli waves ka hai; asal phone speaker par sunna abhi bhi
  nahi hua.
- **Asal QR scan UNTESTED hai.** Print-qr host allowlist se
  surakshit hai, lekin asal phone camera se screen/chhape
  poster par, tirchhe angle, kam roshni aur ~50 cm doori par
  scan — sab UNTESTED.
- **Asal print UNTESTED hai.** Print guard basefont/p-band
  naap taiyaar hain, phone checklist print page, print-qr
  page, score sheet, din checklist, pilot invite aur poster
  print-ready/sim-naape hain, lekin asal printer par A4/A5,
  B&W, Hindi font, margin, tick-box aur ek-page fit — kuch
  chhapa nahi gaya.
- **Asal download/file-picker UNTESTED hai.** Export file aur
  pilot backup ka download/restore test mein prove hai; asal
  phone browser mein download, file-picker se file chunna,
  export kholkar khelna aur restore ka bartav UNTESTED hai.
  Asal clipboard bhi UNTESTED hai — tracker se score-sheet CSV
  copy aur share link copy-paste asal phone browser/chat app
  mein kabhi nahi hui.
- In waves ke naye UNTESTED hisse: export degraded/notice ka
  asal phone download aur asal dheema network par heal
  bartav; share budget/encoded ka asal chat app mein paste
  bartav; print guard ke naape pages ka asal B&W print; sim
  snapshot/input holder asal ungliyon aur asal blur/
  visibility bartav ke saamne; docs sweep ke current size
  daave asal phone ki gati ka saboot nahi hain.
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
   fix hoga. Print guard (`docs/PRINT-P-BAND-WAVE53.md`)
   usi jaanch ki taiyaari hai, uska badal nahi.
4. Audit ka silsila jaari rakho: export degraded/notice,
   share budget/encoded, print guard aur input holder mein
   har parat par naya kinara/chhed mila — "ek baar fix ho
   gaya" ko kabhi "ab bug nahi" mat maano. Shell headroom
   flag (52.5 KiB) aur export pin (106 KiB, largest
   104.8 KiB, pin se 1,203 B) bhi isi list mein rahenge;
   gate/cap badhane ke bajaye shrink/condense hoga, aur pin
   badhe to consciously, naap ke saath.
5. Demo video upload sirf Kunal pass gate ke baad; upload pack
   DRAFT hi rahega jab tak wo pass na de.
6. Jo asal mein ho wahi scorecard mein likho — zeros aur
   toot-phoot samet. Deferred 104/106/107, naye
   genre/account/hosting/subscription, paid pack, itch page
   publish, jam entry aur public lock — sab gate ke baad ya
   alag two-key faisle se. Gate fail ho to pehle product/guide
   fix hoga, extra creators jod kar result dilute nahi hoga.

Board, unchanged: **Users 0 · Revenue ₹0 · Cost ₹0 · Ledger
327/100,000 PASS (Waves 1–53, 3 DEFERRED not counted).**
