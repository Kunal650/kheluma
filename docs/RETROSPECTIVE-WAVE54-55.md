# Kheluma — Wave 54–55 Retrospective

> **Wave 57 sweep note:** ye retrospective Wave 55 ant ka
> record hai — iske board/size number usi samay ke hain,
> historical record hain, badle nahi gaye. Wave 56 integration
> ho gaya hai: current board `docs/BOARD.md` par hai,
> aur neeche "agla kadam" mein likha shell headroom /
> export pin flag `docs/PERF-GATE.md` ke Wave 56 re-naap
> se aage badh gaya hai (comment condense, cap/pin nahi
> badhaya). Real phone/print/screen-reader ab bhi
> UNTESTED hai.

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ

**Board: Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 337/100,000 PASS
(Waves 54–55: 327 → 337, Tasks 331–340, 10 PASS, 0 naye DEFERRED;
purane 3 DEFERRED ab bhi deferred)**
Updated: 2026-12-29. Pichla retrospective:
`docs/RETROSPECTIVE-WAVE52-53.md` (327 par band hua tha);
ye retrospective usi 327 se shuru hota hai.

Kheluma ek maker tool hai. Ye kabhi play-and-earn ya real-money
gaming product nahi hai, aur kisi ko income ka vaada nahi kiya
gaya. Pricing unchanged hai aur kuch bhi sale par nahi hai: free
editor, planned packs ₹199–499, planned bundle ₹999, V1 mein koi
subscription nahi. Ye prices plan hain, sales nahi — revenue ₹0
hai.

## Numbers verify kiye gaye (ledger se, andaza nahi)

Ledger ki Wave 54–55 rows se, aur coordinator ke merge record se:

- Kul task rows: **340** (Tasks 1–340)
- **PASS: 337** · **DEFERRED: 3** (Tasks 104, 106, 107 — teeno
  Wave 9 ke, is period mein koi naya DEFERRED nahi)
- Waves 54–55 mein naye PASS: 5 + 5 = **10**
  (327 + 10 = 337 — board number sahi hai)
- Wave 54 ant par 332, tests ka count **2984**; Wave 55 ant par
  337, tests ka count **3026**. Shuruaat (Wave 53 ant) par 327
  aur tests ka count **2934** tha. Gin-ti bhi milti hai:
  Wave 54 ke naye test 5 + 11 + 10 + 12 + 12 = 50
  (2934 + 50 = 2984) aur Wave 55 ke 6 + 7 + 10 + 13 + 6 = 42
  (2984 + 42 = 3026). Test badhna saboot hai ki code par
  jaanch badhi — ye users, quality-on-phone, ya demand ka
  saboot bilkul nahi hai.
- Shell size: Wave 53 ant par total 867.5 KiB, initial
  615.3 KiB aur headroom 52.5 KiB tha. Wave 54 mein comment
  shrink se total 863.9 KiB, initial 606.7 KiB, headroom
  56.1 KiB hua, gzip cap 235 → 230 KiB re-tighten hua;
  Wave 55 mein validator/storage dedupe + comment condense
  ke baad total 866.2 KiB, initial 607.3 KiB, headroom
  53.8 KiB raha. Shell cap dono waves mein nahi badhaya
  gaya. Load naap Wave 54 mein raw 591,708 B, gzip
  174,815 B; Wave 55 mein raw 592,308 B, gzip 174,589 B.
- Export pin is baar bhi nahi badha: pin 106 KiB dono waves
  mein wahi raha, aur is baar shrink se asal doori bani.
  Wave 54 mein export shrink 2,632 B, demo 103,060 B aur
  largest 105,147 B raha (pin se 3,397 B neeche). Wave 55
  mein CSS prune shrink 12,689 B, demo 91,570 B aur largest
  93,729 B raha — pin se lagbhag 14.5 KiB neeche. Pichhli
  retrospective ka khula flag (largest pin se sirf 1,203 B
  neeche) shrink se band hua, pin badha kar nahi. Ye
  naap hai, phone par download ka saboot nahi.

## Per-wave summary — kya bana

| Wave | Focus | Tasks | PASS | Honest note |
| --- | --- | ---: | ---: | --- |
| 54 | Export shrink/degraded cache/share encoded/input blur/retrospective | 331–335 | 5 | Export shrink (`test/export-shrink-wave54.test.mjs` 5 tests; bootstrap lang-fold + minifier bool/number/comma, shrink 2,632 B, demo 103,060 B, largest 105,147 B, pin 106 KiB nahi badhaya; `docs/EXPORT-SHRINK-WAVE54.md`; real phone UNTESTED), export degraded cache aur fix (`test/export-degraded-cache-wave54.test.mjs` 11 tests; css zehreela roop style ban jaata tha, `createSfx` non-function aur kata source degraded gina hi nahi jaata tha — cache zehreela, self-heal kabhi nahi — teeno fix, heal pin; `docs/EXPORT-DEGRADED-CACHE-WAVE54.md`; real phone/screen-reader UNTESTED), share encoded aur fix (`test/share-encoded-wave54.test.mjs` 10 tests; markdown-escape, 9 Bharatiya lipi + Urdu ank, QP soft break/UTF-8, keycap marker ginati se bahar doosra game chhupata tha — sab fix, kata link kabhi nahi khulta, CRC pin barkarar; `docs/SHARE-ENCODED-WAVE54.md`; real phone UNTESTED), input blur aur fix (`test/input-blur-wave54.test.mjs` 12 tests; pagehide par daba atka, Ctrl/Meta/Alt + IME shortcut game chalata tha, `lostpointercapture` par daba atka, inherited action throw — sab fix, hash barkarar; `docs/INPUT-BLUR-WAVE54.md`; real phone UNTESTED), Wave 52–53 retrospective (`docs/RETROSPECTIVE-WAVE52-53.md`; gate 0/10 sach, deferred 104/106/107 barkarar, Captain650 sign-off pending sach, UNTESTED list; 12 tests). 327 → 332. |
| 55 | Export shrink CSS prune/degraded sfx/share lipi/input shortcut/docs stale sweep | 336–340 | 5 | Export shrink CSS prune (`test/export-shrink-wave55.test.mjs` 6 tests; editor-only selector prune 12,689 B, demo 91,570 B, largest 93,729 B, pin 106 KiB nahi badhaya, anjaan selector fail-safe bacha; `docs/EXPORT-SHRINK-WAVE55.md`; real phone UNTESTED), export degraded sfx aur fix (`test/export-degraded-sfx-wave55.test.mjs` 7 tests; partial sfx object file giraata tha, play-time crash frame loop maarta tha, toota module mari file banata tha — teeno parat fix, heal pin; `docs/EXPORT-DEGRADED-SFX-WAVE55.md`; real phone/screen-reader UNTESTED), share lipi aur fix (`test/share-lipi-wave55.test.mjs` 10 tests; lagbhag 300 roop-jaanch, sab 66 Unicode Nd ank-block + 30 Bharatiya lipi ek hi ginati mein, kata link kabhi nahi khulta; `docs/SHARE-LIPI-WAVE55.md`; real phone UNTESTED), input shortcut aur fix (`test/input-shortcut-wave55.test.mjs` 13 tests; right/middle pointerup primary daba kaat deta tha, IME Process/229 kood lagata tha, kharab getter par daba atka, touch button focus mein Space/Enter band control tha — sab fix, hash barkarar; `docs/INPUT-SHORTCUT-WAVE55.md`; real phone UNTESTED), docs stale sweep (`test/docs-stale-sweep-wave55.test.mjs` 6 tests; Wave 53/54 docs par supersede/integration note, guard mutation proof 7/7; `docs/DOCS-STALE-SWEEP-WAVE55.md`; total 866.2 KiB headroom 53.8 KiB cap nahi badhaya, export pin 106 KiB nahi badhaya). 332 → 337. |

Dono waves ka pattern ek hi hai: **pichhli wave ke fix ke kinaron
ki gehri jaanch, aur size pin ko badhaaye bina shrink se jagah
banana** — export degraded Wave 54 mein css/`createSfx`/kata-source
zehreela roop aur Wave 55 mein partial sfx, play-time crash aur
toota module band hua; share encoded Wave 54 mein markdown-escape,
9 lipi ank, QP aur keycap aaye aur Wave 55 mein sab 66 Nd
ank-block ek hi ginati mein aa gaye, par CRC jaanch dono baar
barkarar rahi; input Wave 54 mein pagehide/modifier/
`lostpointercapture` aur Wave 55 mein right pointerup, IME
Process/229, kharab getter aur focus-hold band hue; export size
Wave 54 mein 2,632 B aur Wave 55 mein 12,689 B shrink hua, pin
ek baar bhi nahi badha. Koi naya genre, nayi mechanic, account,
hosting ya subscription nahi ghusa.

## Bug kahani — fix ke kinare, guard ke chhed

Sach pehle: **in dono waves ki sabse badi jeet naye feature
nahi, pichhle fix ke kinaron par mile bug aur pin badhaaye bina
export shrink hai.**

- **Wave 54, export shrink (Task 331): pin nahi badha,
  shrink se jagah bani.** Largest pin se sirf 765 B neeche
  aa gaya tha. Bootstrap lang-fold aur minifier
  bool/number/comma shrink se 2,632 B kata, demo
  103,060 B aur largest 105,147 B hua, pin 106 KiB wahi
  raha. Key/property/method naam kabhi nahi kate, number
  spelling wapas parse karke identical double par hi
  jeetti hai. Real phone UNTESTED hai.
- **Wave 54, export degraded cache (Task 332): zehreela
  roop degraded gina hi nahi jaata tha.** Adhoora comment
  ya string ke andar ka css rule asal style maan liya
  jaata tha, `createSfx` non-function aur kata source bhi
  degraded nahi gina jaata tha — isliye cache zehreela
  rehta aur server theek hone par bhi self-heal kabhi
  nahi hota tha. Ab teeno roop degraded/fail gine jaate
  hain, culprit cache khaali hota hai aur heal sach mein
  hota hai. Real phone aur real screen reader UNTESTED
  hai.
- **Wave 54, share encoded (Task 333): encoded roop doosra
  game chhupata tha.** Markdown-escaped link chup editor
  tha, 9 Bharatiya lipi + Urdu ank ginati se bahar the,
  QP soft break/UTF-8 aur keycap marker bhi doosra sahi
  game chhupa dete the. Ab sab roop ek hi ginati aur CRC
  faisle mein hain, aur kata/badla link kabhi nahi
  khulta — CRC pin barkarar hai. Real phone UNTESTED hai
  — asal chat app mein paste par kya hota hai, ye bhi
  UNTESTED hai.
- **Wave 54, input blur (Task 334): daba atka rehta tha,
  shortcut game chalata tha.** Pagehide (bfcache/nav) par
  daba atka reh sakta tha, Ctrl/Meta/Alt + game key aur
  IME composition game chalata aur browser shortcut bhi
  rokta tha, `lostpointercapture` par daba atka rehta
  tha, aur inherited action naam (`toString` aadi) throw
  karta tha. Ab sab fix hain aur normal hash barkarar
  hai. Real phone UNTESTED hai.
- **Wave 55, export shrink CSS prune (Task 336): editor
  CSS player file mein ja rahi thi.** Export player ke
  DOM mein editor-only selector kabhi match nahi hote,
  phir bhi woh CSS har export file mein ja rahi thi.
  Prune se 12,689 B kata, demo 91,570 B aur largest
  93,729 B hua, pin 106 KiB nahi badhaya gaya. Anjaan/
  custom selector fail-safe bacha rehta hai, print aur
  reduced-motion rule bache. Real phone UNTESTED hai.
- **Wave 55, export degraded sfx (Task 337): toota sfx
  mari file banata tha.** Partial sfx object par export
  "safal" bolta tha par file boot par gir jaati thi,
  play-time crash frame loop maar deta tha, aur
  module-level toota sfx mari file banata tha — notice
  nahi, cache zehreela, self-heal kabhi nahi. Ab teeno
  parat fix hain: exporter shape jaanch, bootstrap
  backstop, aur har sfx call surakshit — awaaz
  best-effort, khel kabhi na ruke. Real phone aur real
  screen reader UNTESTED hai; asal speaker par awaaz bhi
  UNTESTED hai.
- **Wave 55, share lipi (Task 338): bache hue ank-block
  ginati se bahar the.** Sinhala, Tibetan, Ol Chiki samet
  bache hue lipi ank akele nahi khulte the aur doosra
  sahi game chhup jaata tha; NEL aur Braille blank space
  marker todte the. Lagbhag 300 roop-jaanch ke baad ab
  sab 66 Unicode Nd ank-block ek hi niyam par hain aur
  kata/badla link kabhi nahi khulta — CRC pin barkarar
  hai. Real phone UNTESTED hai.
- **Wave 55, input shortcut (Task 339): right pointerup
  primary daba kaat deta tha.** Left daba ho aur right
  dabakar chhodo to primary daba kat jaata tha; IME
  `Process`/229 confirm par kood lagata tha; kharab
  event getter par daba atka rehta tha; aur touch button
  focus mein Space/Enter band control tha — keyboard
  user ke liye kuch hota hi nahi tha. Ab sab fix hain,
  browser shortcut dono taraf bacha hai, aur normal hash
  barkarar hai. Real phone UNTESTED hai — asal ungliyon
  ka bartav abhi naapa nahi gaya.
- **Wave 55, docs stale sweep (Task 340): stale daave phir
  mile, fix hue.** Wave 53/54 ke docs supersede/
  integration ho chuke the par note nahi tha; guard
  mutation proof 7/7 ke saath sakht hua. Sach ye bhi hai
  ki shell total 866.2 KiB aur headroom 53.8 KiB raha
  (cap nahi badhaya) aur export largest 93,729 B pin se
  lagbhag 14.5 KiB neeche aaya, pin 106 KiB nahi badhaya
  gaya — dono sach ek saath likhe hain, ek chhupaya nahi
  gaya.

## Kya deferred raha — aur kya sirf "nahi hua"

**Naye DEFERRED: 0.** Waves 54–55 ke 10 tasks sab PASS hue.
Lekin PASS ka matlab "sab ho gaya" nahi hai; neeche ki cheezein
jaan-boojh kar nahi hui aur ledger/docs mein waisa hi likha hai:

| Cheez | Haalat | Wajah |
| --- | --- | --- |
| Tasks 104 (multi-level), 106 (power-up/double jump), 107 (coin magnet/heart) | Ab bhi **DEFERRED**, count nahi hue | Wave 9 co-boss gate: scope expansion/new mechanic pilot proof se pehle nahi. Is period mein in par kaam nahi hua — ye gate compliance hai, bhool nahi. |
| Demo video upload | **Nahi hua** | Upload pack ab bhi DRAFT hai, Kunal pass gate ke peeche; video kahin upload nahi, koi public link nahi, koi fake link nahi. |
| Naya outreach / follow-up bhejna | Nahi bheja gaya | Pilot replies awaited hain; follow-up timing plan ke hisaab se hi hoga, bina fresh agreement ke koi naya touch nahi, Reddit route band hai. |
| Pilot session / phone jaanch / print / scan / download | Nahi hua | Export shrink/degraded fix, share encoded/lipi aur input fix taiyaar hain; asal session, asal phone jaanch, asal print, asal QR scan aur asal phone download — kuch nahi hua. |
| Board snapshot cron lagana | Nahi lagaya gaya | Pichhli waves ki taiyaari waisi ki waisi hai; two-key gate ke bina cron nahi lagega. |
| Paid pack / public lock / sale | Gate ke peeche | Pilot gate 0/10 hai (neeche); pricing plan hai, sale nahi, koi payment path nahi khula. |
| Shell size / export pin | **Shrink se sudhra, cap unchanged, pin nahi badha** | Shell total 867.5 → 866.2 KiB, headroom 52.5 → 53.8 KiB, cap nahi badhaya, gzip cap 235 → 230 KiB re-tighten; export pin 106 KiB dono waves mein wahi, largest 104.8 KiB se 93,729 B, pin se lagbhag 14.5 KiB neeche. Pichhla khula flag shrink se band hua, pin badha kar nahi. |
| Final trademark/domain/handle checks | Baaki | "Kheluma" abhi bhi working name hai — legal clearance nahi hua. |

## Captain650 gate compliance

Captain650 co-boss hai; two-key PASS public merges, pricing aur
claims par lagta hai. Is period mein compliance kaam ke scope aur
docs ke shabdon se dikhta hai:

1. **Pilot-serving-only scope gate chala.** Waves 54–55 ke
   saare 10 tasks pilot gate ko serve karte hain (export
   shrink, export degraded cache, share encoded, input
   blur, retrospective, export shrink CSS prune, export
   degraded sfx, share lipi, input shortcut, docs stale
   sweep). Scope expansion ek bhi nahi: 104/106/107
   deferred hi rahe, naya genre/account/hosting/
   subscription nahi aaya.
2. **Claims sach rahe.** Retrospective mein gate 0/10 sach,
   docs sweep ne supersede/integration note sach kiye,
   share encoded/lipi mein chhupa doosra game andaze se
   nahi khulta, export shrink aur shell headroom ke naap
   khule likhe gaye; koi fake rating, fake user ya earning
   vaada nahi. Descriptor wahi hai: "Kheluma: make 2D
   games in your browser"; play-and-earn positioning
   kahin nahi.
3. **Pricing unchanged.** ₹199–499 packs / ₹999 bundle plan hi
   hain, kuch sale par nahi gaya, koi payment path nahi khula.
4. **"Taiyaar" ko "ho gaya" nahi likha.** Export fix ke saath
   "real phone UNTESTED", degraded sfx ke saath "asal
   speaker UNTESTED", share lipi ke saath "asal chat app
   paste UNTESTED" — har jagah saaf likha hai.
5. **Gate/cap chupke se nahi badha.** Shell cap wahi raha,
   gzip cap ulta 235 → 230 KiB re-tighten hua, aur export
   pin 106 KiB bhi wahi raha; jagah lang-fold, CSS prune
   aur comment shrink se bani, naap ke saath khula likha
   hai — chupke se nahi.

Ek sach ye bhi hai: ledger mein Waves 54–55 ke liye Captain650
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
Waves 54–55 ki taiyaari ne gate ko ek bhi point aage nahi
badhaya, aur ye retrospective aisa daava bhi nahi karta.

| # | Criterion | Target | Actual |
| --- | --- | --- | ---: |
| 1 | Creators jo maker try karein | 10 creators | **0 / 10** |
| 2 | Bina madad 30 minute se kam mein playable game publish | ≥ 7 of 10 | **0 / 10** |
| 3 | Game link share ya kisi aur ka game remix | ≥ 3 of 10 | **0 / 10** |
| 4 | Dusre din second session ke liye wapas | ≥ 2 of 10 | **0 / 10** |
| 5 | Approved payment path se paid commitment | ≥ 1 | **0 / 10** |

- **Users 0. Revenue ₹0. Cost ₹0.** Export shrink/degraded
  fix, share encoded/lipi, input blur/shortcut, docs
  sweep — inmein se kuch bhi kisi criterion mein count
  nahi hota. Outreach, post ki permission, live post,
  like, waitlist, ya "haan, try karunga" bhi nahi.
- **Pilot replies abhi awaited hain** — ek bhi pilot session
  nahi hua, is period mein koi naya outreach nahi bheja gaya.
- Dashboard aur scorecard kabhi disagree karein to scorecard
  rows source of truth hain.

## Honest limits — Waves 54–55 ke baad bhi jo UNTESTED hai

- **Real phone abhi bhi UNTESTED hai.** Ye sabse bada unknown
  hai aur Waves 54–55 mein bhi nahi hata. Export shrink/
  degraded fix, share encoded/lipi, input blur/shortcut —
  sab Node/simulation evidence hain; phone par FPS,
  validate samay, paint feel, asal ungliyon ka pinch/pan
  bartav, asal heap — kuch measured nahi.
- **Asal screen reader UNTESTED hai.** Pages, card, aria label,
  select aur export degraded notice ka sahi `lang`
  (`hi-Latn`/`hi`/`en`) aur aria-live bartav code/test level
  par hai; asal screen reader (TalkBack/VoiceOver/NVDA) ke
  saath editor, pages, share landing aur export chalana
  abhi baaki hai.
- **Asal speaker UNTESTED hai.** Degraded sfx fix ke baad bhi
  asal phone speaker par awaaz/mute sunna abhi bhi nahi
  hua.
- **Asal QR scan UNTESTED hai.** Print-qr host allowlist se
  surakshit hai, lekin asal phone camera se screen/chhape
  poster par, tirchhe angle, kam roshni aur ~50 cm doori par
  scan — sab UNTESTED.
- **Asal print UNTESTED hai.** Phone checklist print page,
  print-qr page, score sheet, din checklist, pilot invite
  aur poster print-ready/sim-naape hain, lekin asal printer
  par A4/A5, B&W, Hindi font, margin, tick-box aur ek-page
  fit — kuch chhapa nahi gaya.
- **Asal download/file-picker UNTESTED hai.** Export file aur
  pilot backup ka download/restore test mein prove hai; asal
  phone browser mein download, file-picker se file chunna,
  export kholkar khelna aur restore ka bartav UNTESTED hai.
  Asal clipboard bhi UNTESTED hai — tracker se score-sheet CSV
  copy aur share link copy-paste asal phone browser/chat app
  mein kabhi nahi hui.
- In waves ke naye UNTESTED hisse: export shrink/degraded ka
  asal phone download aur asal dheema network par heal
  bartav; share encoded/lipi ka asal chat app mein paste
  bartav; input blur/shortcut asal ungliyon, asal IME aur
  asal pagehide/visibility bartav ke saamne; docs sweep ke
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
   fix hoga.
4. Audit ka silsila jaari rakho: export degraded, share
   encoded/lipi aur input holder/shortcut mein har parat par
   naya kinara/chhed mila — "ek baar fix ho gaya" ko kabhi
   "ab bug nahi" mat maano. Shell headroom (53.8 KiB) aur
   export pin (106 KiB, largest 93,729 B) bhi isi list mein
   rahenge; gate/cap badhane ke bajaye shrink/condense hoga,
   aur pin badhe to consciously, naap ke saath.
5. Demo video upload sirf Kunal pass gate ke baad; upload pack
   DRAFT hi rahega jab tak wo pass na de.
6. Jo asal mein ho wahi scorecard mein likho — zeros aur
   toot-phoot samet. Deferred 104/106/107, naye
   genre/account/hosting/subscription, paid pack, itch page
   publish, jam entry aur public lock — sab gate ke baad ya
   alag two-key faisle se. Gate fail ho to pehle product/guide
   fix hoga, extra creators jod kar result dilute nahi hoga.

Board, unchanged: **Users 0 · Revenue ₹0 · Cost ₹0 · Ledger
337/100,000 PASS (Waves 1–55, 3 DEFERRED not counted).**
