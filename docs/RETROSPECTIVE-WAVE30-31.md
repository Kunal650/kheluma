# Kheluma — Wave 30–31 Retrospective

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ

**Board: Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 217/100,000 PASS
(Waves 30–31: 207 → 217, Tasks 211–220, 10 PASS, 0 naye DEFERRED;
purane 3 DEFERRED ab bhi deferred)**
Updated: 2026-12-28. Pichla retrospective:
`docs/RETROSPECTIVE-WAVE28-29.md` (ledger 207 par band hua tha);
ye retrospective usi 207 se shuru hota hai.

Kheluma ek maker tool hai. Ye kabhi play-and-earn ya real-money
gaming product nahi hai, aur kisi ko income ka vaada nahi kiya
gaya. Pricing unchanged hai aur kuch bhi sale par nahi hai: free
editor, planned packs ₹199–499, planned bundle ₹999, V1 mein koi
subscription nahi. Ye prices plan hain, sales nahi — revenue ₹0
hai.

## Numbers verify kiye gaye (ledger se, andaza nahi)

`docs/LEDGER.md` aur `CHANGELOG.md` ki Wave 30–31 rows se, aur
coordinator ke merge record se:

- Kul task rows: **220** (Tasks 1–220)
- **PASS: 217** · **DEFERRED: 3** (Tasks 104, 106, 107 — teeno
  Wave 9 ke, is period mein koi naya DEFERRED nahi)
- Waves 30–31 mein naye PASS: 5 + 5 = **10**
  (207 + 10 = 217 — board number sahi hai)
- Wave 30 ant par ledger **212** raha; Wave 31 ant par ledger
  **217**, tests ka count **1680**, commit `51b6f40`.
  Shuruaat (Wave 29 ant) par ledger 207 aur tests ka count
  **1600** tha. Wave 30 ke beech ke merge ka alag tests/commit
  record yahan uplabdh nahi hai, isliye koi beech ka number
  invent nahi kiya gaya. Test badhna saboot hai ki code par
  jaanch badhi — ye users, quality-on-phone, ya demand ka
  saboot bilkul nahi hai.

## Per-wave summary — kya bana

| Wave | Focus | Tasks | PASS | Honest note |
| --- | --- | ---: | ---: | --- |
| 30 | Export shrink/canvas tile/backup naam/Hindi guard/retrospective | 211–215 | 5 | Export runtime shrink (demo export 146,626 → 91,363 B, **−37.7%**; pahadi 148,713 → 93,450 B, dense 170,858 → 115,595 B; dead-declaration elimination + strings slim export-time par, behaviour trace hi/en/hinglish byte-identical, external requests 0; `test/export-shrink.test.mjs` ≤100 KiB pin; `docs/EXPORT-RUNTIME-SHRINK-WAVE30.md`; 160 KiB gate headroom ~15 → ~69 KiB — pichhli wave ka khula flag ab band, gate badhaya nahi gaya; real phone UNTESTED; shell headroom 20.2 KiB patla flag khula raha), canvas tile coverage aur + fix (`test/canvas-tile-more.test.mjs` 13 tests, har level size/CSS-backing/zoom/pinch/DPR/drag 12 disha; 3 asal bug fix — neeche bug section; `docs/CANVAS-TILE-TEST-WAVE30.md`, real phone UNTESTED), pilot backup file naam Hindi (naam ASCII `kheluma-pilot-backup-YYYY-MM-DD.json` barkarar — Devanagari mangling risk; page par Hindi mein exact naam + Downloads folder samjhaya; restore naam par nirbhar nahi, content jaanch hoti hai — purana/badla/Devanagari/.txt naam bhi chalta hai, sahi-naam-galat-content reject, naam leak nahi; 7 naye tests; asal phone download UNTESTED), Hindi copy guard aur (`test/hindi-copy-guard.test.mjs` 11 → 15 tests, 679 entries/39 modules auto-discovery, Devanagari/placeholder/copy/docs button-naam guard, 3 mutation proof fail→restore; asal copy fix — हिन्दी canonical, static button label, मॉडल/सारांश; `docs/HINDI-COPY-GUARD-WAVE30.md`), Wave 28–29 retrospective (gate 0/10 sach, deferred 104/106/107 barkarar, Captain650 sign-off pending sach, UNTESTED list; 12 tests). Ledger 207 → 212. |
| 31 | Shell headroom/pinch-pan/export play sim/phone checklist/docs sweep | 216–220 | 5 | Shell headroom wapas (comment condense 35 shell files, code lines identical verify; total 899.8 → 858.8 KiB, headroom 20.2 → **61.2 KiB**, initial 640.1 → 608.8 KiB, cap nahi badhaya, headroom pin 20 → 50 KiB; real phone UNTESTED), pinch/pan gehri jaanch + fix (`test/pinch-pan-more.test.mjs` 16 tests; 4 asal bug fix — neeche bug section; real phone UNTESTED), export khel asal play sim (`test/export-play-sim.test.mjs` 10 tests; **6/6 templates** export ke andar ke sim mein bot se jeet tak, verbatim replay par HUD jeet, external requests 0, haar/door/touch verify; `docs/EXPORT-PLAY-SIM.md`; asal phone/browser UNTESTED), pilot din phone checklist Hindi (`docs/PILOT-DAY-PHONE-CHECKLIST-HINDI.md`, 10 jaanchen PASS/FAIL/UNTESTED table ke saath, gate 0/10 sach; guard test 12 tests; asal phone UNTESTED — checklist taiyaar hai, jaanch hui nahi), docs stale sweep (pilot-pack.html ka ledger daava 117 → 212, README/PERF-GATE/LOAD-TIME/OFFLINE/RELEASE ke size daave current naap par, docs-numbers guard mein html sweep + size pins; historical docs nahi chhue). Ledger 212 → 217. |

Dono waves ka pattern ek hi hai: **khule flag band karna,
dobara jaanch, aur pilot taiyaari** — Wave 29 ka export
headroom flag Wave 30 mein shrink se band hua, usi wave mein
khula shell headroom flag Wave 31 mein comment condense se
band hua (dono baar cap/gate badhaye bina), canvas/pinch/pan
ki gehri jaanch mein asal bug mile, export khel ko jeet tak
sim mein chalaya gaya, aur pilot din ki phone checklist bani.
Koi naya genre, nayi mechanic, account, hosting ya
subscription nahi ghusa.

## Bug kahani — flag band hue, aur jaanch mein asal bug mile

Sach pehle: **in dono waves ki sabse badi jeet naye feature
nahi, band hue flag aur mile hue bug hain.**

- **Wave 30, export runtime shrink (Task 211): pichhla khula
  flag band hua.** Wave 29 ke perf remeasure mein likha tha ki
  single-file export runtime 160 KiB gate se sirf ~15 KiB
  headroom par hai — "flag hai, fix nahi". Wave 30 mein wahi
  fix hua: demo export 146,626 → 91,363 B (**−37.7%**),
  headroom ~15 → ~69 KiB, aur behaviour trace hi/en/hinglish
  byte-identical raha (chhota hua, bartav nahi badla). Gate
  badha kar aaram nahi liya gaya; ≤100 KiB ka pin laga taaki
  runtime chupke se phir na badhe. Asal phone par download/
  khulna ab bhi UNTESTED hai.
- **Wave 30, canvas tile (Task 212): 3 asal bug mile aur fix
  hue.** (1) 3px border mapping galat tile deta tha. (2)
  Resize par pan atka reh jaata tha — clampZoomToGame se
  theek hua. (3) Pinch center drift karta tha —
  gesture-snapshot se theek hua. Ye sab Node evidence par
  fix hue; asal ungliyon se phone par ab bhi UNTESTED hai.
- **Wave 30, pilot backup naam (Task 213): bug nahi, khatra
  band hua.** File naam ASCII barkarar rakha gaya kyunki
  Devanagari naam kuch phone/file-system par mangling ka
  shikaar ho sakta hai; page par Hindi mein exact naam aur
  Downloads folder samjhaya gaya. Asli suraksha ye hai ki
  restore naam nahi dekhta — content jaanch hoti hai, isliye
  purana/badla/Devanagari/.txt naam bhi chalta hai aur
  sahi-naam-galat-content reject hota hai. Asal phone
  download/file-picker ab bhi UNTESTED hai.
- **Wave 30, Hindi copy guard (Task 214): guard 679 entries
  tak badha.** Auto-discovery 39 modules tak gaya, 3 mutation
  proof (fail→restore) se saabit hua ki guard asal bigaad
  pakadta hai, aur asal copy fix bhi hue (हिन्दी canonical,
  static button label, मॉडल/सारांश). Copy saaf hona asal
  Hindi padhne wale ke saamne saabit nahi hua — koi asal
  user abhi hai hi nahi.
- **Wave 31, shell headroom (Task 216): dusra flag bhi cap
  badhaye bina band hua.** Wave 30 mein shell headroom
  20.2 KiB patla flag khula tha. Wave 31 mein 35 shell files
  ke comment condense hue, code lines identical verify huin,
  total 899.8 → 858.8 KiB aur headroom 20.2 → **61.2 KiB**
  ho gaya; cap nahi badhaya gaya aur headroom pin 20 → 50
  KiB sakht hua. Comment ghataana code sudhaar nahi hai —
  ye sirf jagah wapas laana hai, aur waisa hi likha hai.
- **Wave 31, pinch/pan (Task 217): 4 asal bug mile aur fix
  hue.** (1) Pan-mode mein 2 → 1 ungli par dead ungli reh
  jaati thi. (2) startDist 0/tiny par zoom kud jaata tha.
  (3) NaN/Infinity pointer par bartav bigadta tha. (4) Pinch
  ke beech zoom-button/resize par snap-back hota tha. Ye
  Wave 30 ke pinch center drift fix ka hi aage ka hissa hai:
  pehle center theek hua, phir kinaron par aur bug mile.
  Real phone par asal ungliyon se ab bhi UNTESTED hai.
- **Wave 31, export play sim (Task 218): 6/6 templates jeet
  tak chale.** Export ke andar ka sim bot se jeet tak gaya,
  verbatim replay par HUD jeet dikhi, external requests 0
  rahe, haar/door/touch bhi verify hue. Ye bot ka saboot
  hai, insaan ka nahi — asal phone/browser mein export
  kholkar khelna ab bhi UNTESTED hai.
- **Wave 31, docs sweep (Task 220): stale daave phir mile,
  phir saaf hue.** pilot-pack.html mein ledger daava 117 par
  atka tha (guard sirf .md dekhta tha) aur kai size daave
  purane naap par the. Sab current hue, guard mein html
  sweep + size pins jude, historical docs nahi chhue gaye.
  Sweep ka teesri baar stale pakadna dikhata hai ki guard
  kaam ka hai — aur ye bhi ki bina guard ke daave fisalte
  rehte hain.

## Kya deferred raha — aur kya sirf "nahi hua"

**Naye DEFERRED: 0.** Waves 30–31 ke 10 tasks sab PASS hue.
Lekin PASS ka matlab "sab ho gaya" nahi hai; neeche ki cheezein
jaan-boojh kar nahi hui aur ledger/docs mein waisa hi likha hai:

| Cheez | Haalat | Wajah |
| --- | --- | --- |
| Tasks 104 (multi-level), 106 (power-up/double jump), 107 (coin magnet/heart) | Ab bhi **DEFERRED**, count nahi hue | Wave 9 co-boss gate: scope expansion/new mechanic pilot proof se pehle nahi. Is period mein in par kaam nahi hua — ye gate compliance hai, bhool nahi. |
| Demo video upload | **Nahi hua** | Upload pack ab bhi DRAFT hai, Kunal pass gate ke peeche; video kahin upload nahi, koi public link nahi, koi fake link nahi. |
| Naya outreach / follow-up bhejna | Nahi bheja gaya | Pilot replies awaited hain; follow-up timing plan ke hisaab se hi hoga, bina fresh agreement ke koi naya touch nahi, Reddit route band hai. |
| Pilot session / phone jaanch / print / scan / download | Nahi hua | Phone checklist (219) taiyaar hai; asal session, asal phone jaanch, asal print, asal QR scan aur asal phone download — kuch nahi hua. |
| Board snapshot cron lagana | Nahi lagaya gaya | Pichhli waves ki taiyaari waisi ki waisi hai; two-key gate ke bina cron nahi lagega. |
| Paid pack / public lock / sale | Gate ke peeche | Pilot gate 0/10 hai (neeche); pricing plan hai, sale nahi, koi payment path nahi khula. |
| Export/shell headroom flag | **Dono band** | Export headroom ~69 KiB (211) aur shell headroom 61.2 KiB (216) — dono gate/cap badhaye bina, pins ke saath. Naya khula size flag is period ke ant par nahi hai; iska matlab phone par tez hona saabit nahi hai. |
| Final trademark/domain/handle checks | Baaki | "Kheluma" abhi bhi working name hai — legal clearance nahi hua. |

## Captain650 gate compliance

Captain650 co-boss hai; two-key PASS public merges, pricing aur
claims par lagta hai. Is period mein compliance kaam ke scope aur
docs ke shabdon se dikhta hai:

1. **Pilot-serving-only scope gate chala.** Waves 30–31 ke
   saare 10 tasks pilot gate ko serve karte hain (export
   shrink, canvas tile, backup naam, Hindi guard,
   retrospective, shell headroom, pinch/pan, export play sim,
   phone checklist, docs sweep). Scope expansion ek bhi
   nahi: 104/106/107 deferred hi rahe, naya genre/account/
   hosting/subscription nahi aaya.
2. **Claims sach rahe.** Retrospective mein gate 0/10 sach,
   phone checklist mein har jaanch UNTESTED sach, docs sweep
   ne stale daave current kiye; koi fake rating, fake user
   ya earning vaada nahi. Descriptor wahi hai: "Kheluma:
   make 2D games in your browser"; play-and-earn positioning
   kahin nahi.
3. **Pricing unchanged.** ₹199–499 packs / ₹999 bundle plan hi
   hain, kuch sale par nahi gaya, koi payment path nahi khula.
4. **"Taiyaar" ko "ho gaya" nahi likha.** Export shrink ke
   saath "real phone UNTESTED", play sim ke saath "bot ka
   saboot hai, insaan ka nahi", phone checklist ke saath
   "checklist taiyaar hai, jaanch hui nahi" — har jagah saaf
   likha hai.
5. **Gate/cap chupke se nahi badha.** Export 160 KiB gate aur
   shell cap dono wahi rahe; headroom shrink/condense se
   wapas aaya aur pins sakht hue, aaram ke liye hadd nahi
   badhi.

Ek sach ye bhi hai: ledger mein Waves 30–31 ke liye Captain650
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
Waves 30–31 ki taiyaari ne gate ko ek bhi point aage nahi
badhaya, aur ye retrospective aisa daava bhi nahi karta.

| # | Criterion | Target | Actual |
| --- | --- | --- | ---: |
| 1 | Creators jo maker try karein | 10 creators | **0 / 10** |
| 2 | Bina madad 30 minute se kam mein playable game publish | ≥ 7 of 10 | **0 / 10** |
| 3 | Game link share ya kisi aur ka game remix | ≥ 3 of 10 | **0 / 10** |
| 4 | Dusre din second session ke liye wapas | ≥ 2 of 10 | **0 / 10** |
| 5 | Approved payment path se paid commitment | ≥ 1 | **0 / 10** |

- **Users 0. Revenue ₹0. Cost ₹0.** Export shrink, bug fix,
  play sim, phone checklist, docs sweep — inmein se kuch bhi
  kisi criterion mein count nahi hota. Outreach, post ki
  permission, live post, like, waitlist, ya "haan, try
  karunga" bhi nahi.
- **Pilot replies abhi awaited hain** — ek bhi pilot session
  nahi hua, is period mein koi naya outreach nahi bheja gaya.
- Dashboard aur scorecard kabhi disagree karein to scorecard
  rows source of truth hain.

## Honest limits — Waves 30–31 ke baad bhi jo UNTESTED hai

- **Real phone abhi bhi UNTESTED hai.** Ye sabse bada unknown
  hai aur Waves 30–31 mein bhi nahi hata. Canvas tile,
  pinch/pan, export play sim aur shell headroom — sab
  Node/simulation evidence hain; phone par FPS, validate
  samay, paint feel, asal ungliyon ka pinch/pan bartav —
  kuch measured nahi.
- **Asal screen reader UNTESTED hai.** Hindi copy guard aur
  checklist code/test level par hain; asal screen reader ke
  saath editor chalana abhi baaki hai.
- **Asal speaker UNTESTED hai.** Sound ka phone-speaker sim
  pichhli waves ka hai; asal phone speaker par sunna abhi
  bhi nahi hua.
- **Asal QR scan UNTESTED hai.** Print-qr host allowlist se
  surakshit hai, lekin asal phone camera se screen/chhape
  poster par, tirchhe angle, kam roshni aur ~50 cm doori par
  scan — sab UNTESTED.
- **Asal print UNTESTED hai.** Print-qr page, score sheet,
  din checklist, pilot invite aur poster — sab print-ready
  hain, lekin asal printer par A4, B&W, font, margin,
  ek-page fit — kuch chhapa nahi gaya.
- **Asal download/file-picker UNTESTED hai.** Export file aur
  pilot backup ka download/restore test mein prove hai; asal
  phone browser mein download, file-picker se file chunna,
  export kholkar khelna aur restore ka bartav UNTESTED hai.
  Asal clipboard bhi UNTESTED hai — tracker se score-sheet
  CSV copy asal phone browser mein kabhi nahi hui.
- In waves ke naye UNTESTED hisse: shrink hue export ka asal
  phone par khulna/khelna; backup naam ki Hindi samjhaish
  asal creator ke saamne; phone checklist ki 10 jaanchen
  asal phone par (checklist taiyaar hai, ek bhi jaanch hui
  nahi); docs sweep ke current size daave asal phone ki
  gati ka saboot nahi hain.
- Puraane UNTESTED bhi wahi hain: FPS/frame budget real phone
  par, airplane-mode PWA reload, real-browser IndexedDB,
  install prompt, 320px layout hardware par, pinch/pan asal
  ungliyon se, sticky play layout, native share sheet,
  themes/music asal device par (audio autoplay samet), do-tab
  warning asal browser mein, offline install asal phone par,
  draft recovery asal browser crash ke baad, boot guard ka
  asal browser mein bartav. Saara device evidence abhi bhi
  Node tests, fake-DOM, fake-IndexedDB, fake-AudioContext
  aur software rasterizer hai.
- **Koi asal user nahi hai.** Users 0. Bot win, play sim,
  tutorial minutes aur validator PASS scripted/estimate
  hain, insaan ka saboot nahi. "Mazedaar hai" jaisa koi
  daava kahin nahi kiya gaya, kyunki kisi ne abhi khela hi
  nahi.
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
   (`pilot-day-checklist.html`) aur phone checklist
   (`docs/PILOT-DAY-PHONE-CHECKLIST-HINDI.md`) se chalao,
   consent template, tutor FAQ aur time tracker ke saath, aur
   **real-phone check pehle session ke andar** — creator ke
   apne phone par FPS, validate samay, airplane reload,
   IndexedDB, QR scan, install, sticky layout, native share,
   clipboard, download/restore, export kholkar khelna,
   sound, screen reader jahan mumkin ho. Ye check pilot ka
   hissa hai, formality nahi.
3. Session se pehle invite/poster/score-sheet/checklist ka ek
   asal print aur usi chhape page ka phone scan karke
   print/scan UNTESTED hatao — kagaz par jo toote, wahi pehle
   fix hoga.
4. Audit ka silsila jaari rakho: Wave 30 ke pinch fix ke baad
   Wave 31 mein usi pinch/pan mein 4 aur bug mile the — "ek
   baar fix ho gaya" ko kabhi "ab bug nahi" mat maano.
   Headroom pins (export ≤100 KiB, shell pin 50 KiB) bhi
   isi list mein rahenge; gate/cap badhane ke bajaye shrink
   hoga.
5. Demo video upload sirf Kunal pass gate ke baad; upload pack
   DRAFT hi rahega jab tak wo pass na de.
6. Jo asal mein ho wahi scorecard mein likho — zeros aur
   toot-phoot samet. Deferred 104/106/107, naye
   genre/account/hosting/subscription, paid pack, itch page
   publish, jam entry aur public lock — sab gate ke baad ya
   alag two-key faisle se. Gate fail ho to pehle product/guide
   fix hoga, extra creators jod kar result dilute nahi hoga.

Board, unchanged: **Users 0 · Revenue ₹0 · Cost ₹0 · Ledger
217/100,000 PASS (Waves 1–31, 3 DEFERRED not counted).**
